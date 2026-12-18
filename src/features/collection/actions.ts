"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { resolveFragrance } from "@/features/shared/resolve-fragrance";
import { FieldError, date, number, oneOf, text } from "@/lib/form";

export type FormState = { error?: string };

const STATUSES = ["owned", "finished", "sold"] as const;
const LABELS: Record<string, string> = {
  size_ml: "Format (ml)",
  price: "Prix",
  purchased_on: "Date d'achat",
  remaining_pct: "Quantité restante",
  status: "Statut",
};

function fields(form: FormData) {
  return {
    size_ml: number(form, "size_ml", { min: 0.1, max: 5000 }),
    concentration: text(form, "concentration", 40),
    purchased_on: date(form, "purchased_on"),
    price: number(form, "price", { min: 0, max: 1_000_000 }),
    shop: text(form, "shop", 200),
    remaining_pct: number(form, "remaining_pct", { min: 0, max: 100 }),
    comment: text(form, "comment"),
    status: oneOf(form, "status", STATUSES) ?? "owned",
  };
}

function message(e: unknown) {
  if (e instanceof FieldError) return `Valeur invalide : ${LABELS[e.field] ?? e.field}.`;
  return e instanceof Error ? e.message : "Enregistrement impossible.";
}

export async function addCollectionItem(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  let id: string;
  try {
    const values = fields(form);
    const ref = await resolveFragrance(supabase, form);
    const { data, error } = await supabase.schema("user_data").from("collection_items").insert({ ...ref, ...values }).select("id").single();
    if (error || !data) throw new Error("Enregistrement impossible.");
    id = data.id;

    // Venu de la wishlist : on marque l'envie comme achetée
    const wishId = text(form, "from_wishlist", 60);
    if (wishId) {
      await supabase
        .schema("user_data")
        .from("wishlist_items")
        .update({ purchased_at: new Date().toISOString(), collection_item_id: id })
        .eq("id", wishId);
    }
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath("/collection");
  redirect(`/collection/${id}`);
}

export async function updateCollectionItem(id: string, _: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .schema("user_data")
      .from("collection_items")
      .update({ ...fields(form), updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw new Error("Enregistrement impossible.");
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath("/collection");
  redirect("/collection");
}

export async function deleteCollectionItem(id: string) {
  const supabase = await createClient();
  await supabase.schema("user_data").from("collection_items").delete().eq("id", id);
  revalidatePath("/collection");
  redirect("/collection");
}

/**
 * Relie un flacon saisi à la main à une fiche du catalogue (photo, notes, accords…).
 * Le parfum manuel reste enregistré : rien n'est supprimé.
 */
export async function linkToCatalog(itemId: string, key: string) {
  const supabase = await createClient();
  const [source, ...rest] = key.split(":");
  const externalId = rest.join(":");
  let fragranceId = externalId;
  if (source !== "local") {
    const { importFragrance } = await import("@/lib/catalog/service");
    fragranceId = (await importFragrance(source, externalId)).id;
  }
  const { error } = await supabase
    .schema("user_data")
    .from("collection_items")
    .update({ fragrance_id: fragranceId, manual_fragrance_id: null, updated_at: new Date().toISOString() })
    .eq("id", itemId);
  if (error) throw new Error("Liaison impossible.");
  revalidatePath("/collection");
  revalidatePath(`/collection/${itemId}`);
}
