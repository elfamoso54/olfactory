"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { date, text } from "@/lib/form";

export type FormState = { error?: string };

export async function startWalk(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name", 200);
  if (!name) return { error: "Donne un nom à ta balade." };
  const supabase = await createClient();
  let id: string;
  try {
    const { data, error } = await supabase
      .schema("user_data")
      .from("walks")
      .insert({ name, city: text(form, "city", 100), walked_on: date(form, "walked_on") ?? undefined })
      .select("id")
      .single();
    if (error || !data) throw new Error();
    id = data.id;
    const shops = String(form.get("shops") ?? "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 30);
    if (shops.length) await supabase.schema("user_data").from("walk_shops").insert(shops.map((name, position) => ({ walk_id: id, name, position })));
  } catch {
    return { error: "Création impossible." };
  }
  revalidatePath("/journal/walks");
  redirect(`/journal/walks/${id}`);
}

export async function addShop(walkId: string, form: FormData) {
  const name = text(form, "shop", 200);
  if (!name) return;
  const supabase = await createClient();
  const { count } = await supabase.schema("user_data").from("walk_shops").select("id", { count: "exact", head: true }).eq("walk_id", walkId);
  await supabase.schema("user_data").from("walk_shops").insert({ walk_id: walkId, name, position: count ?? 0 });
  revalidatePath(`/journal/walks/${walkId}`);
}

export async function saveWalkNotes(walkId: string, form: FormData) {
  const supabase = await createClient();
  await supabase.schema("user_data").from("walks").update({ notes: text(form, "notes", 10000) }).eq("id", walkId);
  revalidatePath(`/journal/walks/${walkId}`);
}

export async function endWalk(walkId: string) {
  const supabase = await createClient();
  await supabase.schema("user_data").from("walks").update({ ended_at: new Date().toISOString() }).eq("id", walkId);
  revalidatePath(`/journal/walks/${walkId}`);
  revalidatePath("/journal/walks");
}

export async function reopenWalk(walkId: string) {
  const supabase = await createClient();
  await supabase.schema("user_data").from("walks").update({ ended_at: null }).eq("id", walkId);
  revalidatePath(`/journal/walks/${walkId}`);
}

export async function toggleRevisit(entryId: string, walkId: string, value: boolean) {
  const supabase = await createClient();
  await supabase.schema("user_data").from("journal_entries").update({ to_revisit: value }).eq("id", entryId);
  revalidatePath(`/journal/walks/${walkId}`);
}

export async function deleteWalk(walkId: string) {
  const supabase = await createClient();
  // Les découvertes sont conservées dans le journal (walk_id passe à null)
  await supabase.schema("user_data").from("walks").delete().eq("id", walkId);
  revalidatePath("/journal/walks");
  redirect("/journal/walks");
}
