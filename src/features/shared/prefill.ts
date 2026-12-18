import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { PickerInitial } from "./fragrance-picker";

const UUID = /^[0-9a-f-]{36}$/i;

/** Parfum à présélectionner dans un formulaire (lien depuis une fiche, la wishlist ou le journal). */
export async function getPrefill({ fragrance, manual }: { fragrance?: string; manual?: string }): Promise<PickerInitial> {
  const supabase = await createClient();
  if (fragrance && UUID.test(fragrance)) {
    const { data } = await supabase.schema("catalog").from("fragrances").select("id, name, image_url, brand:brands(name)").eq("id", fragrance).maybeSingle();
    if (data) return { id: data.id, name: data.name, brand: (data.brand as unknown as { name: string }).name, imageUrl: data.image_url };
  }
  if (manual && UUID.test(manual)) {
    const { data } = await supabase.schema("user_data").from("manual_fragrances").select("id, name, brand").eq("id", manual).maybeSingle();
    if (data) return { id: data.id, name: data.name, brand: data.brand, manual: true };
  }
  return null;
}
