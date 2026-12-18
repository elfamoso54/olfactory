import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Confidence, NoteLayer } from "@/lib/catalog/types";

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
}

type Row = {
  id: string; slug: string; name: string; year: number | null; concentration: string | null; gender: string | null;
  family: string | null; subfamily: string | null; description: string | null; image_url: string | null; data_confidence: Confidence;
  brand: { name: string };
  fragrance_notes: { layer: NoteLayer; position: number; note: { name: string } }[];
  fragrance_accords: { strength: number | null; accord: { name: string } }[];
  fragrance_perfumers: { perfumer: { name: string } }[];
  provider_refs: { provider: string; external_id: string; synced_at: string }[];
};

export async function getFragranceBySlug(slug: string): Promise<FragranceDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .schema("catalog")
    .from("fragrances")
    .select(
      "id, slug, name, year, concentration, gender, family, subfamily, description, image_url, data_confidence, brand:brands(name), fragrance_notes(layer, position, note:notes(name)), fragrance_accords(strength, accord:accords(name)), fragrance_perfumers(perfumer:perfumers(name)), provider_refs(provider, external_id, synced_at)",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;
  const r = data as unknown as Row;

  const notes: Record<NoteLayer, string[]> = { top: [], heart: [], base: [], flat: [] };
  [...r.fragrance_notes].sort((a, b) => a.position - b.position).forEach((n) => notes[n.layer].push(n.note.name));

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
    accords: r.fragrance_accords.map((a) => ({ name: a.accord.name, strength: a.strength })),
    sources: r.provider_refs,
  };
}

/** Derniers parfums ajoutés au catalogue local (ceux que tu as déjà consultés). */
export async function getRecentlyViewed(limit = 8) {
  const supabase = await createClient();
  const { data } = await supabase
    .schema("catalog")
    .from("fragrances")
    .select("slug, name, year, family, image_url, brand:brands(name)")
    .order("fetched_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((r) => ({
    slug: r.slug,
    name: r.name,
    year: r.year,
    family: r.family,
    imageUrl: r.image_url,
    brand: (r.brand as unknown as { name: string }).name,
  }));
}
