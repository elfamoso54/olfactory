"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, getUserId } from "@/lib/supabase/server";
import { resolveFragrance } from "@/features/shared/resolve-fragrance";
import { FieldError, date, number, oneOf, text } from "@/lib/form";
import { CRITERIA_KEYS, MOMENTS, type Moment } from "./constants";

export type FormState = { error?: string; saved?: boolean; savedAt?: number };

const LABELS: Record<string, string> = {
  overall_rating: "note globale",
  tested_on: "date du test",
  observed_price: "prix constaté",
};
const message = (e: unknown) =>
  e instanceof FieldError ? `Valeur invalide : ${LABELS[e.field] ?? e.field}.` : e instanceof Error ? e.message : "Enregistrement impossible.";

/** Saisie rapide : parfum + note (facultative). Le reste se complète ensuite. */
export async function quickAddEntry(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  let id: string;
  try {
    const overall_rating = number(form, "overall_rating", { min: 0, max: 10 });
    const ref = await resolveFragrance(supabase, form);
    const walk_id = text(form, "walk_id", 60);
    const { data, error } = await supabase
      .schema("user_data")
      .from("journal_entries")
      .insert({ ...ref, overall_rating, walk_id, place: text(form, "place", 200) })
      .select("id")
      .single();
    if (error || !data) throw new Error("Enregistrement impossible.");
    id = data.id;
    if (walk_id) {
      revalidatePath(`/journal/walks/${walk_id}`);
      return { saved: true, savedAt: Date.now() }; // en balade : on reste sur l'écran de session
    }
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath("/journal");
  redirect(`/journal/${id}?new=1`);
}

export async function updateEntry(id: string, _: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const userId = await getUserId();
  try {
    const values = {
      tested_on: date(form, "tested_on") ?? new Date().toISOString().slice(0, 10),
      overall_rating: number(form, "overall_rating", { min: 0, max: 10 }),
      place: text(form, "place", 200),
      observed_price: number(form, "observed_price", { min: 0, max: 1_000_000 }),
      medium: oneOf(form, "medium", ["skin", "strip"] as const),
      season: oneOf(form, "season", ["spring", "summer", "autumn", "winter"] as const),
      occasion: text(form, "occasion", 60),
      comment: text(form, "comment", 5000),
      to_revisit: form.get("to_revisit") === "on",
      updated_at: new Date().toISOString(),
    };
    const ratings = CRITERIA_KEYS.map((criterion) => ({ criterion, value: number(form, `c_${criterion}`, { min: 0, max: 10 }) }));
    const tags = [...new Set(String(form.get("tags") ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 20);

    const db = supabase.schema("user_data");
    const { error } = await db.from("journal_entries").update(values).eq("id", id);
    if (error) throw new Error("Enregistrement impossible.");

    // Critères : seuls les critères renseignés sont stockés
    await db.from("journal_ratings").delete().eq("entry_id", id);
    const filled = ratings.filter((r) => r.value !== null).map((r) => ({ entry_id: id, ...r }));
    if (filled.length) await db.from("journal_ratings").insert(filled).throwOnError();

    await db.from("entry_tags").delete().eq("entry_id", id);
    if (tags.length && userId) {
      const { data: tagRows } = await db
        .from("tags")
        .upsert(tags.map((name) => ({ name, user_id: userId })), { onConflict: "user_id,name" })
        .select("id")
        .throwOnError();
      await db.from("entry_tags").insert((tagRows ?? []).map((t) => ({ entry_id: id, tag_id: t.id }))).throwOnError();
    }
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath("/journal");
  revalidatePath(`/journal/${id}`);
  return { saved: true };
}

export async function addImpression(entryId: string, _: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  try {
    const moment = oneOf(form, "moment", Object.keys(MOMENTS) as Moment[]);
    if (!moment) throw new Error("Choisis le moment de l'impression.");
    const t = text(form, "text", 5000);
    const rating = number(form, "rating", { min: 0, max: 10 });
    if (!t && rating === null) throw new Error("Écris quelques mots ou donne une note.");
    const { error } = await supabase.schema("user_data").from("journal_impressions").insert({ entry_id: entryId, moment, text: t, rating });
    if (error) throw new Error("Enregistrement impossible.");
  } catch (e) {
    return { error: message(e) };
  }
  revalidatePath(`/journal/${entryId}`);
  return { saved: true };
}

export async function deleteEntry(id: string) {
  const supabase = await createClient();
  const { data: photos } = await supabase.schema("user_data").from("photos").select("storage_path").eq("entry_id", id);
  if (photos?.length) await supabase.storage.from("photos").remove(photos.map((p) => p.storage_path));
  await supabase.schema("user_data").from("journal_entries").delete().eq("id", id);
  revalidatePath("/journal");
  redirect("/journal");
}

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

/** Photo personnelle (déjà compressée par le navigateur), rangée dans le dossier de l'utilisateur. */
export async function uploadEntryPhoto(entryId: string, _: FormState, form: FormData): Promise<FormState> {
  const userId = await getUserId();
  const file = form.get("photo");
  if (!userId) return { error: "Session expirée." };
  if (!(file instanceof File) || file.size === 0) return { error: "Aucune photo choisie." };
  if (!file.type.startsWith("image/")) return { error: "Ce fichier n'est pas une image." };
  if (file.size > MAX_PHOTO_BYTES) return { error: "Photo trop lourde (4 Mo maximum)." };

  const supabase = await createClient();
  const path = `${userId}/journal/${entryId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("photos").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { error: "Envoi de la photo impossible." };
  const { error: dbError } = await supabase.schema("user_data").from("photos").insert({ storage_path: path, entry_id: entryId });
  if (dbError) {
    await supabase.storage.from("photos").remove([path]);
    return { error: "Enregistrement de la photo impossible." };
  }
  revalidatePath(`/journal/${entryId}`);
  return { saved: true };
}

export async function deletePhoto(entryId: string, photoId: string) {
  const supabase = await createClient();
  const { data } = await supabase.schema("user_data").from("photos").select("storage_path").eq("id", photoId).maybeSingle();
  if (data) {
    await supabase.storage.from("photos").remove([data.storage_path]);
    await supabase.schema("user_data").from("photos").delete().eq("id", photoId);
  }
  revalidatePath(`/journal/${entryId}`);
}
