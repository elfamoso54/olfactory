import { NextResponse } from "next/server";
import { createCatalogAdminClient } from "@/lib/supabase/admin.server";

/** TEMPORAIRE : relance la photo d'Hibiscus Mahajád (première photo de test, mise en scène). */
export async function GET() {
  const admin = createCatalogAdminClient();
  const { error } = await admin!.from("fragrances").update({ image_url: null }).eq("slug", "maison-crivelli-hibiscus-mahajad-edp");
  return NextResponse.json({ ok: !error });
}
