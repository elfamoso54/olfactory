import "server-only";
import { createCatalogAdminClient } from "@/lib/supabase/admin.server";
import { pickBottleImage, rankWebCandidates, type ObfProduct, type WebImage } from "./bottle-match";
import { downloadImage, isBottlePackshot, storeBottle, storeBottleFromUrl } from "./bottle-store.server";

const RETRY_AFTER_MS = 30 * 24 * 3600 * 1000; // économise le quota Fragella

/** Recherche Open Beauty Facts (gratuit, sans clé). */
async function searchObf(query: string): Promise<ObfProduct[]> {
  const url = new URL("https://world.openbeautyfacts.org/cgi/search.pl");
  url.search = new URLSearchParams({
    search_terms: query,
    search_simple: "1",
    json: "1",
    page_size: "24",
    fields: "product_name,brands,image_front_url",
  }).toString();
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "Olfactory/0.1 (application personnelle)" },
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
  });
  if (!res.ok) return [];
  const json = (await res.json()) as { products?: ObfProduct[] };
  return Array.isArray(json.products) ? json.products : [];
}

/** Fragella (clé gratuite, quota mensuel réduit) : images de flacons générées par IA. */
async function searchFragella(query: string): Promise<ObfProduct[] | null> {
  const key = process.env.FRAGELLA_API_KEY;
  if (!key) return null;
  const url = new URL("https://api.fragella.com/api/v1/fragrances");
  url.search = new URLSearchParams({ search: query, limit: "5" }).toString();
  const res = await fetch(url, { headers: { "x-api-key": key, Accept: "application/json" }, signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) return null; // quota atteint ou clé refusée : on n'insiste pas
  const json = (await res.json()) as unknown;
  const rows = Array.isArray(json) ? json : [];
  return rows.map((r: Record<string, unknown>) => ({
    product_name: String(r.Name ?? r.name ?? ""),
    brands: String(r.Brand ?? r.brand ?? ""),
    image_front_url: typeof r["Image URL"] === "string" ? (r["Image URL"] as string) : undefined,
  }));
}

/** Recherche d'images web : SerpApi (Google Images, 250/mois gratuits) ou Brave (crédit mensuel gratuit). */
export async function searchWebImages(query: string): Promise<WebImage[] | null> {
  const serp = (process.env.SERPAPI_KEY ?? process.env.SERAPI_KEY);
  const brave = process.env.BRAVE_SEARCH_API_KEY;
  if (serp) {
    const url = new URL("https://serpapi.com/search.json");
    url.search = new URLSearchParams({ engine: "google_images", q: query, hl: "fr", gl: "fr", api_key: serp }).toString();
    const res = await fetch(url, { signal: AbortSignal.timeout(12000), cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { images_results?: { original?: string; thumbnail?: string; title?: string; source?: string; link?: string; original_width?: number; original_height?: number }[] };
    return (json.images_results ?? []).slice(0, 30).flatMap((r) =>
      r.original ? [{ url: r.original, thumb: r.thumbnail ?? null, title: r.title ?? "", source: `${r.source ?? ""} ${r.link ?? ""}`, width: r.original_width ?? null, height: r.original_height ?? null }] : [],
    );
  }
  if (brave) {
    const url = new URL("https://api.search.brave.com/res/v1/images/search");
    url.search = new URLSearchParams({ q: query, count: "30", safesearch: "strict" }).toString();
    const res = await fetch(url, { headers: { Accept: "application/json", "X-Subscription-Token": brave }, signal: AbortSignal.timeout(12000), cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { results?: { title?: string; source?: string; url?: string; thumbnail?: { src?: string }; properties?: { url?: string; width?: number; height?: number } }[] };
    return (json.results ?? []).flatMap((r) =>
      r.properties?.url ? [{ url: r.properties.url, thumb: r.thumbnail?.src ?? null, title: r.title ?? "", source: `${r.source ?? ""} ${r.url ?? ""}`, width: r.properties.width ?? null, height: r.properties.height ?? null }] : [],
    );
  }
  return null;
}

export const imageSearchConfigured = () => Boolean((process.env.SERPAPI_KEY ?? process.env.SERAPI_KEY) || process.env.BRAVE_SEARCH_API_KEY);

/**
 * Ajoute la photo du flacon à une fiche qui n'en a pas : Open Beauty Facts, puis recherche d'images (vraies photos), puis Fragella (IA).
 * Un échec est mémorisé un mois pour ne pas réinterroger la base à chaque visite.
 */
export async function ensureBottleImage(f: { id: string; brand: string; name: string; concentration: string | null }): Promise<string | null> {
  const admin = createCatalogAdminClient();
  if (!admin) return null;
  // La clé dépend des sources actives : ajouter une clé d'API relance la recherche aussitôt
  const sources = `${(process.env.SERPAPI_KEY ?? process.env.SERAPI_KEY) || process.env.BRAVE_SEARCH_API_KEY ? "w" : ""}${process.env.FRAGELLA_API_KEY ? "f" : ""}`;
  const cacheKey = `image11:${f.id}:${sources}`;
  const { data: tried } = await admin.from("search_cache").select("fetched_at").eq("provider", "img").eq("query_norm", cacheKey).maybeSingle();
  if (tried && Date.now() - new Date(tried.fetched_at).getTime() < RETRY_AFTER_MS) return null;

  let url: string | null = null;
  let tag: "obf" | "ai" = "obf";
  let tagWeb = false;
  if (!url) {
    try {
      const results = await searchWebImages(`${f.brand} ${f.name} ${f.concentration ?? ""} parfum`.replace(/\s+/g, " ").trim());
      // Parmi les meilleurs candidats, on préfère un packshot sur fond blanc (comme sur les fiches de référence)
      if (results) {
        let fallback: Buffer | null = null;
        const blocked: string[] = [];
        const candidates = rankWebCandidates(results, f).slice(0, 6);
        for (const candidate of candidates) {
          const buf = await downloadImage(candidate.url, candidate.referer).catch(() => null);
          if (!buf) {
            if (candidate.thumb) blocked.push(candidate.thumb);
            continue;
          }
          // Flacon seul sur fond de studio uniquement (pas de boîte, de mise en scène ni de photo amateur)
          if (await isBottlePackshot(buf)) {
            fallback = buf;
            break;
          }
        }
        // Site qui refuse le téléchargement (Sephora, certaines marques) : vignette du moteur de recherche,
        // même image validée, en plus petit. Mieux qu'aucune photo.
        for (const thumb of fallback ? [] : blocked) {
          const buf = await downloadImage(thumb).catch(() => null);
          if (buf && (await isBottlePackshot(buf))) {
            fallback = buf;
            break;
          }
        }
        if (fallback) {
          url = await storeBottle(f.id, fallback, "web2");
          tagWeb = true;
        }
      }
    } catch {
      // recherche indisponible : on passe à la source suivante
    }
  }
  if (tagWeb) return url;
  // Open Beauty Facts (photos prises par des particuliers) : seulement si c'est bien un flacon seul sur fond propre
  if (!url) {
    try {
      const candidate = pickBottleImage(await searchObf(`${f.brand} ${f.name}`), f);
      const buf = candidate ? await downloadImage(candidate).catch(() => null) : null;
      if (buf && (await isBottlePackshot(buf))) return await storeBottle(f.id, buf, "obf");
    } catch {
      // base indisponible : source suivante
    }
  }
  if (!url) {
    try {
      const products = await searchFragella(`${f.brand} ${f.name}`);
      if (products) {
        url = pickBottleImage(products, f, /^https:\/\//);
        tag = "ai";
      }
    } catch {
      // Fragella indisponible : étiquette typographique
    }
  }
  if (url) {
    // Copie locale : recadrée, en WebP, et elle ne disparaîtra pas si la source change
    try {
      url = await storeBottleFromUrl(f.id, url, tag);
    } catch {
      await admin.from("fragrances").update({ image_url: url }).eq("id", f.id).is("image_url", null);
    }
  } else {
    await admin.from("search_cache").upsert({ provider: "img", query_norm: cacheKey, results: [], fetched_at: new Date().toISOString() });
  }
  return url;
}

/**
 * Après la réponse (sans ralentir la page) : cherche la photo des parfums affichés qui n'en ont pas.
 * Limité à quelques fiches par visite pour ménager les quotas gratuits.
 */
export async function backfillImages(ids: string[], max = 4) {
  const unique = [...new Set(ids)].slice(0, 40);
  if (!unique.length) return;
  const admin = createCatalogAdminClient();
  if (!admin) return;
  // Photos trouvées avec les anciennes règles (« web-… », « obf-… ») : revérifiées une fois, retirées si ce n'est pas un flacon seul
  const { data: old } = await admin.from("fragrances").select("id, image_url").in("id", unique).or("image_url.like.%/web-%,image_url.like.%/obf-%").not("image_url", "like", "%?v=2").limit(12);
  for (const o of old ?? []) {
    const ok = await downloadImage(o.image_url!).then((b) => isBottlePackshot(b, { alreadyTrimmed: true })).catch(() => null);
    if (ok === false) await admin.from("fragrances").update({ image_url: null }).eq("id", o.id).eq("image_url", o.image_url!);
    // Gardée : marquée « ?v=2 » (même fichier) pour ne plus la revérifier
    if (ok === true) await admin.from("fragrances").update({ image_url: `${o.image_url}?v=2` }).eq("id", o.id);
  }
  const { data } = await admin.from("fragrances").select("id, name, concentration, brand:brands(name)").in("id", unique).is("image_url", null).limit(max);
  for (const f of data ?? []) {
    await ensureBottleImage({ id: f.id, name: f.name, concentration: f.concentration, brand: (f.brand as unknown as { name: string }).name }).catch(() => null);
  }
}
