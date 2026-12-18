import "server-only";
import { createClient } from "@/lib/supabase/server";
import { loadSummaries, refKey, UNKNOWN, type FragranceSummary } from "@/features/shared/fragrance-summary";
import { ownedFragranceIds } from "@/features/collection/queries";
import type { Criterion, Medium, Moment, Season } from "./constants";
import type { JournalRow } from "./filters";

export interface JournalEntry extends JournalRow {
  fragrance_id: string | null;
  manual_fragrance_id: string | null;
  walk_id: string | null;
  place: string | null;
  observed_price: number | null;
  comment: string | null;
  to_revisit: boolean;
  fragrance: FragranceSummary;
  tags: string[];
}

export interface Impression {
  id: string;
  moment: Moment;
  text: string | null;
  rating: number | null;
  created_at: string;
}

const COLUMNS =
  "id, fragrance_id, manual_fragrance_id, walk_id, tested_on, place, observed_price, medium, season, occasion, overall_rating, comment, to_revisit, journal_ratings(criterion, value), entry_tags(tag:tags(name))";

type Raw = {
  id: string; fragrance_id: string | null; manual_fragrance_id: string | null; walk_id: string | null; tested_on: string;
  place: string | null; observed_price: string | number | null; medium: Medium | null; season: Season | null; occasion: string | null;
  overall_rating: string | number | null; comment: string | null; to_revisit: boolean;
  journal_ratings: { criterion: Criterion; value: string | number }[];
  entry_tags: { tag: { name: string } | null }[];
};

async function hydrate(rows: Raw[]): Promise<JournalEntry[]> {
  const supabase = await createClient();
  const [map, owned] = await Promise.all([loadSummaries(supabase, rows), ownedFragranceIds()]);
  return rows.map((r) => {
    const f = map.get(refKey(r)) ?? UNKNOWN;
    return {
      id: r.id,
      fragrance_id: r.fragrance_id,
      manual_fragrance_id: r.manual_fragrance_id,
      walk_id: r.walk_id,
      tested_on: r.tested_on,
      place: r.place,
      observed_price: r.observed_price === null ? null : Number(r.observed_price),
      medium: r.medium,
      season: r.season,
      occasion: r.occasion,
      overall_rating: r.overall_rating === null ? null : Number(r.overall_rating),
      comment: r.comment,
      to_revisit: r.to_revisit,
      ratings: Object.fromEntries(r.journal_ratings.map((x) => [x.criterion, Number(x.value)])),
      tags: r.entry_tags.map((t) => t.tag?.name).filter((x): x is string => Boolean(x)),
      fragrance: f,
      brand: f.brand,
      family: f.family,
      owned: owned.has(refKey(r)),
    };
  });
}

export async function listJournal(walkId?: string): Promise<JournalEntry[]> {
  const supabase = await createClient();
  let q = supabase.schema("user_data").from("journal_entries").select(COLUMNS);
  if (walkId) q = q.eq("walk_id", walkId);
  const { data } = await q.order("tested_on", { ascending: false }).order("created_at", { ascending: false });
  return hydrate((data ?? []) as unknown as Raw[]);
}

export async function getJournalEntry(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.schema("user_data").from("journal_entries").select(COLUMNS).eq("id", id).maybeSingle();
  if (!data) return null;
  const [entry] = await hydrate([data as unknown as Raw]);
  const [{ data: impressions }, { data: photos }] = await Promise.all([
    supabase.schema("user_data").from("journal_impressions").select("id, moment, text, rating, created_at").eq("entry_id", id).order("created_at"),
    supabase.schema("user_data").from("photos").select("id, storage_path").eq("entry_id", id).order("created_at"),
  ]);
  const signed = photos?.length
    ? (await supabase.storage.from("photos").createSignedUrls(photos.map((p) => p.storage_path), 3600)).data ?? []
    : [];
  return {
    entry,
    impressions: (impressions ?? []).map((i) => ({ ...i, rating: i.rating === null ? null : Number(i.rating) })) as Impression[],
    photos: (photos ?? []).map((p, i) => ({ id: p.id, url: signed[i]?.signedUrl ?? null })),
  };
}

/** Entrées du même parfum (historique des évaluations). */
export async function otherEntriesFor(entry: JournalEntry) {
  const supabase = await createClient();
  let q = supabase.schema("user_data").from("journal_entries").select("id, tested_on, overall_rating").neq("id", entry.id);
  q = entry.fragrance_id ? q.eq("fragrance_id", entry.fragrance_id) : q.eq("manual_fragrance_id", entry.manual_fragrance_id!);
  const { data } = await q.order("tested_on", { ascending: false });
  return (data ?? []).map((d) => ({ ...d, overall_rating: d.overall_rating === null ? null : Number(d.overall_rating) }));
}

export async function listTags() {
  const supabase = await createClient();
  const { data } = await supabase.schema("user_data").from("tags").select("name").order("name");
  return (data ?? []).map((t) => t.name);
}
