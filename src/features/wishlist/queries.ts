import "server-only";
import { createClient } from "@/lib/supabase/server";
import { loadSummaries, refKey, UNKNOWN, type FragranceSummary } from "@/features/shared/fragrance-summary";

export interface Wish {
  id: string;
  fragrance_id: string | null;
  manual_fragrance_id: string | null;
  indicative_price: number | null;
  target_price: number | null;
  priority: 1 | 2 | 3;
  comment: string | null;
  purchased_at: string | null;
  collection_item_id: string | null;
  created_at: string;
  fragrance: FragranceSummary;
}

const COLUMNS = "id, fragrance_id, manual_fragrance_id, indicative_price, target_price, priority, comment, purchased_at, collection_item_id, created_at";

async function hydrate(rows: Omit<Wish, "fragrance">[]): Promise<Wish[]> {
  const supabase = await createClient();
  const map = await loadSummaries(supabase, rows);
  return rows.map((r) => ({
    ...r,
    indicative_price: r.indicative_price === null ? null : Number(r.indicative_price),
    target_price: r.target_price === null ? null : Number(r.target_price),
    fragrance: map.get(refKey(r)) ?? UNKNOWN,
  }));
}

export async function listWishes() {
  const supabase = await createClient();
  const { data } = await supabase.schema("user_data").from("wishlist_items").select(COLUMNS).order("created_at", { ascending: false });
  return hydrate((data ?? []) as Omit<Wish, "fragrance">[]);
}

export async function getWish(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.schema("user_data").from("wishlist_items").select(COLUMNS).eq("id", id).maybeSingle();
  return data ? (await hydrate([data as Omit<Wish, "fragrance">]))[0] : null;
}

export async function isWished(fragranceId: string) {
  const supabase = await createClient();
  const { count } = await supabase
    .schema("user_data")
    .from("wishlist_items")
    .select("id", { count: "exact", head: true })
    .eq("fragrance_id", fragranceId)
    .is("purchased_at", null);
  return (count ?? 0) > 0;
}

/** Prix retenu pour le budget : prix souhaité, sinon prix indicatif. */
export const budgetPrice = (w: Pick<Wish, "target_price" | "indicative_price">) => w.target_price ?? w.indicative_price;

export function sortWishes(rows: Wish[], sort: "priority" | "budget" | "date") {
  const byDate = (a: Wish, b: Wish) => b.created_at.localeCompare(a.created_at);
  if (sort === "priority") return [...rows].sort((a, b) => a.priority - b.priority || byDate(a, b));
  if (sort === "budget") return [...rows].sort((a, b) => (budgetPrice(a) ?? Infinity) - (budgetPrice(b) ?? Infinity) || byDate(a, b));
  return [...rows].sort(byDate);
}
