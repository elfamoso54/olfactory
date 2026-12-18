import "server-only";
import { createCatalogAdminClient } from "@/lib/supabase/admin.server";
import { pickBottleImage, type ObfProduct } from "./bottle-match";
import { storeBottleFromUrl } from "./bottle-store.server";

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

/**
 * Ajoute la photo du flacon à une fiche qui n'en a pas : Open Beauty Facts (vraie photo), sinon Fragella.
 * Un échec est mémorisé un mois pour ne pas réinterroger la base à chaque visite.
 */
export async function ensureBottleImage(f: { id: string; brand: string; name: string; concentration: string | null }): Promise<string | null> {
  const admin = createCatalogAdminClient();
  if (!admin) return null;
  const cacheKey = `image:${f.id}`;
  const { data: tried } = await admin.from("search_cache").select("fetched_at").eq("provider", "img").eq("query_norm", cacheKey).maybeSingle();
  if (tried && Date.now() - new Date(tried.fetched_at).getTime() < RETRY_AFTER_MS) return null;

  let url: string | null = null;
  let tag: "obf" | "ai" = "obf";
  try {
    url = pickBottleImage(await searchObf(`${f.brand} ${f.name}`), f);
  } catch {
    return null; // réseau : on réessaiera à la prochaine visite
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
