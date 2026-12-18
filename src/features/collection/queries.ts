import "server-only";
import { createClient } from "@/lib/supabase/server";
import { loadSummaries, refKey, UNKNOWN, type FragranceSummary } from "@/features/shared/fragrance-summary";
import type { CollectionRow } from "./stats";

export interface CollectionItem extends CollectionRow {
  fragrance: FragranceSummary;
  size_ml: number | null;
  concentration: string | null;
  shop: string | null;
  remaining_pct: number | null;
  comment: string | null;
  fragrance_id: string | null;
  manual_fragrance_id: string | null;
}

const COLUMNS = "id, fragrance_id, manual_fragrance_id, size_ml, concentration, purchased_on, price, shop, remaining_pct, comment, status";

type Raw = Omit<CollectionItem, "fragrance" | "name" | "brand" | "family">;

async function hydrate(rows: Raw[]): Promise<CollectionItem[]> {
  const supabase = await createClient();
  const summaries = await loadSummaries(supabase, rows);
  return rows.map((r) => {
    const f = summaries.get(refKey(r)) ?? UNKNOWN;
    return {
      ...r,
      price: r.price === null ? null : Number(r.price),
      size_ml: r.size_ml === null ? null : Number(r.size_ml),
      fragrance: f,
      name: f.name,
      brand: f.brand,
      family: f.family,
    };
  });
}

export async function listCollection(): Promise<CollectionItem[]> {
  const supabase = await createClient();
  const { data } = await supabase.schema("user_data").from("collection_items").select(COLUMNS).order("created_at", { ascending: false });
  return hydrate((data ?? []) as Raw[]);
}

export async function getCollectionItem(id: string): Promise<CollectionItem | null> {
  const supabase = await createClient();
  const { data } = await supabase.schema("user_data").from("collection_items").select(COLUMNS).eq("id", id).maybeSingle();
  if (!data) return null;
  return (await hydrate([data as Raw]))[0];
}

/** Le parfum est-il possédé ? (pour les filtres du journal et la fiche parfum) */
export async function ownedFragranceIds(): Promise<Set<string>> {
  const supabase = await createClient();
  const { data } = await supabase.schema("user_data").from("collection_items").select("fragrance_id, manual_fragrance_id").eq("status", "owned");
  return new Set((data ?? []).map((r) => refKey(r)));
}
