"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { resolveFragrance } from "@/features/shared/resolve-fragrance";
import { FieldError, number, text } from "@/lib/form";

export type FormState = { error?: string };

function fields(form: FormData) {
  return {
    indicative_price: number(form, "indicative_price", { min: 0, max: 1_000_000 }),
    target_price: number(form, "target_price", { min: 0, max: 1_000_000 }),
    priority: number(form, "priority", { min: 1, max: 3 }) ?? 2,
    comment: text(form, "comment"),
  };
}

const message = (e: unknown) =>
  e instanceof FieldError ? "Un prix ou la priorité est invalide." : e instanceof Error ? e.message : "Enregistrement impossible.";

export async function addWish(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  try {
    const values = fields(form);
    const ref = await resolveFragrance(supabase, form);
    const { error } = await supabase.schema("user_data").from("wishlist_items").insert({ ...ref, ...values });
    if (error) throw new Error("Enregistrement impossible.");
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath("/wishlist");
  redirect("/wishlist");
}

export async function updateWish(id: string, _: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  try {
    const { error } = await supabase.schema("user_data").from("wishlist_items").update(fields(form)).eq("id", id);
    if (error) throw new Error("Enregistrement impossible.");
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath("/wishlist");
  redirect("/wishlist");
}

export async function deleteWish(id: string) {
  const supabase = await createClient();
  await supabase.schema("user_data").from("wishlist_items").delete().eq("id", id);
  revalidatePath("/wishlist");
  redirect("/wishlist");
}

/** Ajout en un geste depuis une fiche parfum (cœur). Ne crée pas de doublon. */
export async function toggleWishFromFragrance(fragranceId: string, slug: string) {
  const supabase = await createClient();
  const table = supabase.schema("user_data").from("wishlist_items");
  const { data: existing } = await table.select("id").eq("fragrance_id", fragranceId).is("purchased_at", null).maybeSingle();
  if (existing) await table.delete().eq("id", existing.id);
  else await table.insert({ fragrance_id: fragranceId });
  revalidatePath(`/fragrance/${slug}`);
  revalidatePath("/wishlist");
}
