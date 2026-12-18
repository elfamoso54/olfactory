import { NextResponse } from "next/server";
import { createCatalogAdminClient } from "@/lib/supabase/admin.server";
import { searchWebImages } from "@/lib/catalog/bottle-image.server";
import { rankWebCandidates } from "@/lib/catalog/bottle-match";
import { downloadImage, hasCleanBackground } from "@/lib/catalog/bottle-store.server";

/** TEMPORAIRE : montre les candidats photo d'un parfum (diagnostic). */
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug") ?? "";
  const admin = createCatalogAdminClient()!;
  const { data: f } = await admin.from("fragrances").select("id, name, concentration, image_url, brand:brands(name)").eq("slug", slug).single();
  if (!f) return NextResponse.json({ ok: false });
  const t = { name: f.name, concentration: f.concentration, brand: (f.brand as unknown as { name: string }).name };
  const results = (await searchWebImages(`${t.brand} ${t.name} ${t.concentration ?? ""} flacon parfum`.trim())) ?? [];
  const ranked = rankWebCandidates(results, t);
  const checks = [];
  for (const c of ranked.slice(0, 6)) {
    let err = "";
    const buf = await downloadImage(c.url, c.referer).catch((e) => ((err = String(e?.message ?? e)), null));
    checks.push({ u: c.url.slice(0, 100), score: c.score, dl: !!buf, err, clean: buf ? await hasCleanBackground(buf) : null });
  }
  return NextResponse.json({ t, image: f.image_url, results: results.slice(0, 12).map((r) => [r.url.slice(0, 110), r.title.slice(0, 70), r.source.slice(0, 70)]), checks });
}
