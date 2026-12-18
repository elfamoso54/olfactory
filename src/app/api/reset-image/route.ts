import { NextResponse } from "next/server";
import { createCatalogAdminClient } from "@/lib/supabase/admin.server";
import { searchWebImages } from "@/lib/catalog/bottle-image.server";
import { rankWebImages } from "@/lib/catalog/bottle-match";
import { downloadImage, hasCleanBackground } from "@/lib/catalog/bottle-store.server";

/** TEMPORAIRE : relance la photo d'un parfum et montre les candidats (diagnostic). */
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug") ?? "maison-crivelli-hibiscus-mahajad-edp";
  const admin = createCatalogAdminClient()!;
  const { data: f } = await admin.from("fragrances").select("id, name, concentration, brand:brands(name)").eq("slug", slug).single();
  await admin.from("fragrances").update({ image_url: null }).eq("slug", slug);
  if (!f) return NextResponse.json({ ok: false });
  const t = { name: f.name, concentration: f.concentration, brand: (f.brand as unknown as { name: string }).name };
  const results = (await searchWebImages(`${t.brand} ${t.name} ${t.concentration ?? ""} flacon parfum`.trim())) ?? [];
  const ranked = rankWebImages(results, t);
  const checks = [];
  for (const u of ranked.slice(0, 5)) {
    const buf = await downloadImage(u).catch(() => null);
    checks.push({ u, dl: !!buf, clean: buf ? await hasCleanBackground(buf) : null });
  }
  return NextResponse.json({ ok: true, results: results.slice(0, 15).map((r) => ({ url: r.url.slice(0, 140), title: r.title, source: r.source })), checks });
}
