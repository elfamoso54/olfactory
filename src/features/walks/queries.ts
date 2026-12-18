import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface Walk {
  id: string;
  name: string;
  walked_on: string;
  city: string | null;
  notes: string | null;
  ended_at: string | null;
  shops: { id: string; name: string }[];
  entry_count: number;
}

export async function listWalks(): Promise<Walk[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .schema("user_data")
    .from("walks")
    .select("id, name, walked_on, city, notes, ended_at, walk_shops(id, name, position), journal_entries(count)")
    .order("walked_on", { ascending: false });
  return (data ?? []).map(toWalk);
}

export async function getWalk(id: string): Promise<Walk | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .schema("user_data")
    .from("walks")
    .select("id, name, walked_on, city, notes, ended_at, walk_shops(id, name, position), journal_entries(count)")
    .eq("id", id)
    .maybeSingle();
  return data ? toWalk(data) : null;
}

type Raw = {
  id: string; name: string; walked_on: string; city: string | null; notes: string | null; ended_at: string | null;
  walk_shops: { id: string; name: string; position: number }[];
  journal_entries: { count: number }[];
};

function toWalk(r: unknown): Walk {
  const w = r as Raw;
  return {
    id: w.id,
    name: w.name,
    walked_on: w.walked_on,
    city: w.city,
    notes: w.notes,
    ended_at: w.ended_at,
    shops: [...w.walk_shops].sort((a, b) => a.position - b.position).map(({ id, name }) => ({ id, name })),
    entry_count: w.journal_entries[0]?.count ?? 0,
  };
}
