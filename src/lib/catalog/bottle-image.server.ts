import "server-only";
import { createCatalogAdminClient } from "@/lib/supabase/admin.server";
import { pickBottleImage, type ObfProduct } from "./bottle-match";

const RETRY_AFTER_MS = 7 * 24 * 3600 * 1000;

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

/**
 * Ajoute la photo du flacon à une fiche qui n'en a pas, depuis Open Beauty Facts.
 * Un échec est mémorisé une semaine pour ne pas réinterroger la base à chaque visite.
 */
export async function ensureBottleImage(f: { id: string; brand: string; name: string; concentration: string | null }): Promise<string | null> {
  const admin = createCatalogAdminClient();
  if (!admin) return null;
  const cacheKey = `image:${f.id}`;
  const { data: tried } = await admin.from("search_cache").select("fetched_at").eq("provider", "obf").eq("query_norm", cacheKey).maybeSingle();
  if (tried && Date.now() - new Date(tried.fetched_at).getTime() < RETRY_AFTER_MS) return null;

  let url: string | null = null;
  try {
    url = pickBottleImage(await searchObf(`${f.brand} ${f.name}`), f);
  } catch {
    return null; // réseau : on réessaiera à la prochaine visite
  }
  if (url) {
    await admin.from("fragrances").update({ image_url: url }).eq("id", f.id).is("image_url", null);
  } else {
    await admin.from("search_cache").upsert({ provider: "obf", query_norm: cacheKey, results: [], fetched_at: new Date().toISOString() });
  }
  return url;
}
