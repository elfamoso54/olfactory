import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createCatalogAdminClient } from "@/lib/supabase/admin.server";
import { cleanName, normalize, toYear } from "./normalize";
import { splitConcentration } from "./providers/tenml";

/**
 * Sélections éditoriales tirées de l'index 10ML (données réelles, filtres publics de l'API).
 * Mises en cache 7 jours dans catalog.search_cache pour rester rapides et polis envers la source.
 */
const BASE = "https://mcp.10ml.com/api/v1";
const TTL = 7 * 24 * 3600 * 1000;

export interface Pick {
  provider: "tenml";
  externalId: string;
  name: string;
  brand: string;
  family: string | null;
  year: number | null;
  character: string | null;
  slug: string | null; // fiche déjà dans ton catalogue
  imageUrl: string | null;
}

export interface Theme {
  id: string;
  title: string;
  kicker: string;
  blurb: string;
  params: Record<string, string>;
  tone: "ivory" | "beige" | "bordeaux" | "brown";
}

export const THEMES: Theme[] = [
  { id: "boises", title: "Bois précieux", kicker: "Collection", blurb: "Cèdre, santal, vétiver : la colonne vertébrale de la parfumerie.", params: { family: "woody" }, tone: "brown" },
  { id: "roses", title: "Roses modernes", kicker: "Collection", blurb: "La fleur la plus travaillée, loin du cliché poudré.", params: { notes_include: "rose" }, tone: "bordeaux" },
  { id: "gourmands", title: "Gourmandises", kicker: "Collection", blurb: "Vanille, praliné, tonka : la douceur assumée.", params: { accords: "gourmand" }, tone: "beige" },
  { id: "agrumes", title: "Éclats d'agrumes", kicker: "Collection", blurb: "Bergamote et néroli pour les jours lumineux.", params: { family: "citrus" }, tone: "ivory" },
  { id: "oud", title: "Le goût de l'oud", kicker: "Collection", blurb: "Résines et bois sombres, de l'Orient à la niche européenne.", params: { notes_include: "oud" }, tone: "brown" },
  { id: "iris", title: "Iris & poudre", kicker: "Collection", blurb: "La matière la plus chère du monde, froide et veloutée.", params: { notes_include: "iris" }, tone: "ivory" },
];

const SEASON_THEME: Record<string, Omit<Theme, "id" | "tone">> = {
  winter: { title: "L'hiver se porte boisé", kicker: "Saison", blurb: "Des sillages chauds et enveloppants pour les jours courts.", params: { season: "winter" } },
  spring: { title: "Le printemps en fleurs", kicker: "Saison", blurb: "Verts, floraux, lumineux : le réveil.", params: { season: "spring" } },
  summer: { title: "L'été, peau nue", kicker: "Saison", blurb: "Frais, solaires, aériens.", params: { season: "summer" } },
  autumn: { title: "Automne ambré", kicker: "Saison", blurb: "Épices, cuir et feuilles mortes.", params: { season: "autumn" } },
};

export function currentSeason(d = new Date()): keyof typeof SEASON_THEME {
  const m = d.getMonth();
  return m === 11 || m <= 1 ? "winter" : m <= 4 ? "spring" : m <= 7 ? "summer" : "autumn";
}

export function seasonTheme(d = new Date()): Theme {
  const s = currentSeason(d);
  return { id: `saison-${s}`, tone: "beige", ...SEASON_THEME[s] };
}

export function findTheme(id: string): Theme | null {
  if (id.startsWith("saison-")) {
    const s = id.slice(7);
    return SEASON_THEME[s] ? { id, tone: "beige", ...SEASON_THEME[s] } : null;
  }
  return THEMES.find((t) => t.id === id) ?? null;
}

async function cached<T>(key: string, load: () => Promise<T>): Promise<T | null> {
  const supabase = await createClient();
  const { data } = await supabase.schema("catalog").from("search_cache").select("results, fetched_at").eq("provider", "tenml-editorial").eq("query_norm", key).maybeSingle();
  if (data && Date.now() - new Date(data.fetched_at).getTime() < TTL) return data.results as T;
  try {
    const fresh = await load();
    await createCatalogAdminClient()?.from("search_cache").upsert({ provider: "tenml-editorial", query_norm: key, results: fresh as unknown as object, fetched_at: new Date().toISOString() });
    return fresh;
  } catch {
    return (data?.results as T | undefined) ?? null; // copie périmée plutôt que rien
  }
}

async function get(path: string): Promise<unknown> {
  const res = await fetch(`${BASE}${path}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

type RawHit = { id?: string; name?: string; house?: string; family?: string; year?: number; character?: string };

/** Les fiches déjà dans ton catalogue apportent leur photo et leur lien direct. */
async function attachLocal(picks: Omit<Pick, "slug" | "imageUrl">[]): Promise<Pick[]> {
  if (!picks.length) return [];
  const supabase = await createClient();
  const { data } = await supabase.schema("catalog").from("provider_refs").select("external_id, fragrance:fragrances(slug, image_url)").eq("provider", "tenml").in("external_id", picks.map((p) => p.externalId));
  const map = new Map((data ?? []).map((r) => [r.external_id, r.fragrance as unknown as { slug: string; image_url: string | null }]));
  return picks.map((p) => ({ ...p, slug: map.get(p.externalId)?.slug ?? null, imageUrl: map.get(p.externalId)?.image_url ?? null }));
}

export async function themePicks(theme: Theme, limit = 20): Promise<Pick[]> {
  const qs = new URLSearchParams({ ...theme.params, limit: String(Math.min(limit, 20)) }).toString();
  const raw = await cached(`theme:${qs}`, async () => {
    const json = (await get(`/perfumes?${qs}`)) as { results?: RawHit[] };
    return (json.results ?? [])
      .filter((r) => r.id && r.name && r.house)
      .map((r) => ({
        provider: "tenml" as const,
        externalId: r.id!,
        name: splitConcentration(cleanName(r.name!, r.house!)).name,
        brand: r.house!,
        family: r.family ?? null,
        year: toYear(r.year),
        character: r.character ?? null,
      }));
  });
  return attachLocal(raw ?? []);
}

export interface House {
  id: string;
  name: string;
  country: string | null;
  founded: number | null;
  count: number;
  knownFor: string[];
}

/** Maisons de niche de l'index, pour la rubrique « Maisons à découvrir ». */
export async function nicheHouses(limit = 12): Promise<House[]> {
  const raw = await cached("houses:niche", async () => {
    const json = (await get("/houses")) as { houses?: { id: string; name: string; country?: string; type?: string; founded?: number; perfumes_in_index?: number; known_for?: string[] }[] };
    return (json.houses ?? [])
      .filter((h) => h.type === "niche")
      .map((h) => ({ id: h.id, name: h.name, country: h.country ?? null, founded: h.founded ?? null, count: h.perfumes_in_index ?? 0, knownFor: h.known_for ?? [] }));
  });
  // Rotation hebdomadaire stable : chaque semaine, d'autres maisons
  const list = raw ?? [];
  const week = Math.floor(Date.now() / (7 * 24 * 3600 * 1000));
  const start = list.length ? (week * 5) % list.length : 0;
  return [...list.slice(start), ...list.slice(0, start)].slice(0, limit);
}

export const pickHref = (p: Pick) => (p.slug ? `/fragrance/${p.slug}` : `/open?provider=tenml&id=${encodeURIComponent(p.externalId)}`);
export const houseQuery = (h: House) => `/search?q=${encodeURIComponent(normalize(h.name))}`;

/** Rotation quotidienne d'une liste, pour varier l'ouverture d'un jour à l'autre. */
export function rotateDaily<T>(list: T[], step = 3): T[] {
  const day = Math.floor(Date.now() / 86400000);
  const start = list.length ? (day * step) % list.length : 0;
  return [...list.slice(start), ...list.slice(0, start)];
}

/**
 * Prépare les photos des sélections affichées (à lancer après la réponse) : importe les fiches
 * pas encore connues puis cherche leur photo. Quelques-unes par visite, pour ménager les quotas.
 */
export async function warmPicks(picks: Pick[], max = 3) {
  const { importFragrance } = await import("./service");
  const { backfillImages } = await import("./bottle-image.server");
  const ids: string[] = [];
  // Déjà au catalogue : on récupère l'identifiant (pour revérifier une ancienne photo) ; sinon on importe, quelques-unes par visite
  const known = picks.filter((p) => p.slug).map((p) => p.slug!);
  if (known.length) {
    const admin = createCatalogAdminClient();
    const { data } = admin ? await admin.from("fragrances").select("id").in("slug", known) : { data: [] };
    ids.push(...(data ?? []).map((r) => r.id as string));
  }
  for (const p of picks.filter((x) => !x.slug).slice(0, max)) {
    const r = await importFragrance(p.provider, p.externalId).catch(() => null);
    if (r) ids.push(r.id);
  }
  await backfillImages(ids, max);
}
