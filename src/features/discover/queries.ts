import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Confidence, NoteLayer } from "@/lib/catalog/types";
import { normalize } from "@/lib/catalog/normalize";

export interface FragranceDetail {
  id: string;
  slug: string;
  name: string;
  brand: string;
  year: number | null;
  concentration: string | null;
  gender: string | null;
  family: string | null;
  subfamily: string | null;
  description: string | null;
  imageUrl: string | null;
  confidence: Confidence;
  perfumers: string[];
  notes: Record<NoteLayer, string[]>;
  accords: { name: string; strength: number | null }[];
  sources: { provider: string; external_id: string; synced_at: string }[];
  community: CommunityInfo | null;
}

/** Repères publiés par une source (10ML) : saisons, moments, tenue et sillage sur 5. Jamais estimés par nous. */
export interface CommunityInfo {
  source: string;
  seasons: string[];
  occasions: string[];
  longevity: number | null;
  projection: number | null;
}

function readCommunity(refs: { provider: string; raw?: unknown }[]): CommunityInfo | null {
  for (const r of refs) {
    if (r.provider !== "tenml") continue;
    const p = (r.raw as { perfume?: Record<string, unknown> } | null)?.perfume;
    if (!p) continue;
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
    const n = (v: unknown) => (typeof v === "number" && v >= 1 && v <= 5 ? v : null);
    const info = { source: "10ML", seasons: list(p.seasons), occasions: list(p.occasions), longevity: n(p.longevity), projection: n(p.projection) };
    if (info.seasons.length || info.occasions.length || info.longevity || info.projection) return info;
  }
  return null;
}

type Row = {
  id: string; slug: string; name: string; year: number | null; concentration: string | null; gender: string | null;
  family: string | null; subfamily: string | null; description: string | null; image_url: string | null; data_confidence: Confidence;
  brand: { name: string };
  fragrance_notes: { layer: NoteLayer; position: number; note: { name: string } }[];
  fragrance_accords: { strength: number | null; accord: { name: string } }[];
  fragrance_perfumers: { perfumer: { name: string } }[];
  provider_refs: { provider: string; external_id: string; synced_at: string; raw: unknown }[];
};

export async function getFragranceBySlug(slug: string): Promise<FragranceDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .schema("catalog")
    .from("fragrances")
    .select(
      "id, slug, name, year, concentration, gender, family, subfamily, description, image_url, data_confidence, brand:brands(name), fragrance_notes(layer, position, note:notes(name)), fragrance_accords(strength, accord:accords(name)), fragrance_perfumers(perfumer:perfumers(name)), provider_refs(provider, external_id, synced_at, raw)",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;
  const r = data as unknown as Row;

  const notes: Record<NoteLayer, string[]> = { top: [], heart: [], base: [], flat: [] };
  [...r.fragrance_notes].sort((a, b) => a.position - b.position).forEach((n) => notes[n.layer].push(capitalize(n.note.name)));

  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    brand: r.brand.name,
    year: r.year,
    concentration: r.concentration,
    gender: r.gender,
    family: r.family,
    subfamily: r.subfamily,
    description: r.description,
    imageUrl: r.image_url,
    confidence: r.data_confidence,
    perfumers: r.fragrance_perfumers.map((p) => p.perfumer.name),
    notes,
    accords: r.fragrance_accords.map((a) => ({ name: capitalize(a.accord.name), strength: a.strength })),
    sources: r.provider_refs.map(({ provider, external_id, synced_at }) => ({ provider, external_id, synced_at })),
    community: readCommunity(r.provider_refs),
  };
}

/** Derniers parfums ajoutés au catalogue local (ceux que tu as déjà consultés). */
export async function getRecentlyViewed(limit = 8) {
  const supabase = await createClient();
  const { data } = await supabase
    .schema("catalog")
    .from("fragrances")
    .select("id, slug, name, year, family, image_url, brand:brands(name)")
    .order("fetched_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((r) => ({
    id: r.id as string,
    slug: r.slug,
    name: r.name,
    year: r.year,
    family: r.family,
    imageUrl: r.image_url,
    brand: (r.brand as unknown as { name: string }).name,
  }));
}

/** Fiches du catalogue local, filtrées par mots (marque ou nom). */
export async function listCatalog(query = "", limit = 24) {
  const supabase = await createClient();
  let q = supabase.schema("catalog").from("fragrances").select("slug, name, year, family, image_url, brand:brands(name)");
  for (const word of normalize(query).split(" ").filter(Boolean).slice(0, 6)) q = q.ilike("search_text", `%${word}%`);
  const { data } = await q.order("fetched_at", { ascending: false }).limit(limit);
  return (data ?? []).map((r) => ({
    slug: r.slug,
    name: r.name,
    year: r.year,
    family: r.family,
    imageUrl: r.image_url,
    brand: (r.brand as unknown as { name: string }).name,
  }));
}

/** Les sources n'écrivent pas toutes les noms de la même façon (« floral » / « Woody »). */
const capitalize = (v: string) => v.charAt(0).toLocaleUpperCase("fr") + v.slice(1);
