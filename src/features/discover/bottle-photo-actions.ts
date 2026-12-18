"use server";

import { revalidatePath } from "next/cache";
import { getUserId } from "@/lib/supabase/server";
import { storeBottle, storeBottleFromUrl } from "@/lib/catalog/bottle-store.server";
import type { FormState } from "@/features/journal/actions";

const MAX_BYTES = 4 * 1024 * 1024;

/** Ta photo du flacon (fichier) : recadrée, convertie, puis image de la fiche. */
export async function uploadBottlePhoto(fragranceId: string, slug: string, _: FormState, form: FormData): Promise<FormState> {
  if (!(await getUserId())) return { error: "Session expirée." };
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Aucune photo choisie." };
  if (!file.type.startsWith("image/")) return { error: "Ce fichier n'est pas une image." };
  if (file.size > MAX_BYTES) return { error: "Photo trop lourde (4 Mo maximum)." };
  try {
    await storeBottle(fragranceId, Buffer.from(await file.arrayBuffer()));
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath(`/fragrance/${slug}`);
  return { saved: true, savedAt: Date.now() };
}

/** Lien d'une photo officielle (site de la marque) : copiée chez toi pour ne jamais expirer. */
export async function setBottleFromUrl(fragranceId: string, slug: string, _: FormState, form: FormData): Promise<FormState> {
  if (!(await getUserId())) return { error: "Session expirée." };
  const url = String(form.get("url") ?? "");
  if (!url.trim()) return { error: "Colle le lien de l'image." };
  try {
    await storeBottleFromUrl(fragranceId, url);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath(`/fragrance/${slug}`);
  return { saved: true, savedAt: Date.now() };
}
