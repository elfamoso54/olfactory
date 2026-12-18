"use server";

import { revalidatePath } from "next/cache";
import { getUserId } from "@/lib/supabase/server";
import { createCatalogAdminClient } from "@/lib/supabase/admin.server";
import type { FormState } from "@/features/journal/actions";

const BUCKET = "bottles";
const MAX_BYTES = 4 * 1024 * 1024;

/** Ta propre photo du flacon, quand aucune source gratuite n'en fournit. Elle devient l'image de la fiche. */
export async function uploadBottlePhoto(fragranceId: string, slug: string, _: FormState, form: FormData): Promise<FormState> {
  if (!(await getUserId())) return { error: "Session expirée." };
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Aucune photo choisie." };
  if (!file.type.startsWith("image/")) return { error: "Ce fichier n'est pas une image." };
  if (file.size > MAX_BYTES) return { error: "Photo trop lourde (4 Mo maximum)." };

  const admin = createCatalogAdminClient();
  if (!admin) return { error: "Clé serveur manquante." };
  const path = `${fragranceId}/${crypto.randomUUID()}.jpg`;
  const put = () => admin.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });

  let { error } = await put();
  if (error) {
    await admin.storage.createBucket(BUCKET, { public: true, fileSizeLimit: MAX_BYTES, allowedMimeTypes: ["image/*"] });
    ({ error } = await put());
  }
  if (error) return { error: "Envoi de la photo impossible." };

  const url = admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  const { error: dbError } = await admin.from("fragrances").update({ image_url: url }).eq("id", fragranceId);
  if (dbError) return { error: "Enregistrement impossible." };
  revalidatePath(`/fragrance/${slug}`);
  return { saved: true };
}
