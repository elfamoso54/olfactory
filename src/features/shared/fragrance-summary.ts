import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Ce qu'il faut pour afficher un parfum dans une liste, qu'il vienne du catalogue ou d'une saisie manuelle. */
export interface FragranceSummary {
  key: string;
  slug: string | null; // null = parfum saisi à la main (pas de fiche catalogue)
  name: string;
  brand: string;
  year: number | null;
  concentration: string | null;
  family: string | null;
  imageUrl: string | null;
}

export interface FragranceLink {
  fragrance_id: string | null;
  manual_fragrance_id: string | null;
}

export const refKey = (r: FragranceLink) => (r.fragrance_id ? `c:${r.fragrance_id}` : `m:${r.manual_fragrance_id}`);

/** Charge en deux requêtes les résumés de tous les parfums référencés par des lignes personnelles. */
export async function loadSummaries(supabase: SupabaseClient, rows: FragranceLink[]) {
  const catalogIds = [...new Set(rows.map((r) => r.fragrance_id).filter((x): x is string => Boolean(x)))];
  const manualIds = [...new Set(rows.map((r) => r.manual_fragrance_id).filter((x): x is string => Boolean(x)))];
  const out = new Map<string, FragranceSummary>();

  if (catalogIds.length) {
    const { data } = await supabase
      .schema("catalog")
      .from("fragrances")
      .select("id, slug, name, year, concentration, family, image_url, brand:brands(name)")
      .in("id", catalogIds);
    for (const f of data ?? []) {
      out.set(`c:${f.id}`, {
        key: `c:${f.id}`,
        slug: f.slug,
        name: f.name,
        brand: (f.brand as unknown as { name: string }).name,
        year: f.year,
        concentration: f.concentration,
        family: f.family,
        imageUrl: f.image_url,
      });
    }
  }
  if (manualIds.length) {
    const { data } = await supabase
      .schema("user_data")
      .from("manual_fragrances")
      .select("id, name, brand, year, concentration")
      .in("id", manualIds);
    for (const f of data ?? []) {
      out.set(`m:${f.id}`, {
        key: `m:${f.id}`,
        slug: null,
        name: f.name,
        brand: f.brand,
        year: f.year,
        concentration: f.concentration,
        family: null,
        imageUrl: null,
      });
    }
  }
  return out;
}

export const UNKNOWN: FragranceSummary = {
  key: "?",
  slug: null,
  name: "Parfum supprimé",
  brand: "",
  year: null,
  concentration: null,
  family: null,
  imageUrl: null,
};
