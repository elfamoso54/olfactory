import { type NextRequest, NextResponse } from "next/server";
import { searchWebImages } from "@/lib/catalog/bottle-image.server";
import { pickWebImage } from "@/lib/catalog/bottle-match";
import { prepareBottle } from "@/lib/catalog/bottle-store.server";
import { createCatalogAdminClient } from "@/lib/supabase/admin.server";

/** TEMPORAIRE : diagnostic de la recherche de photos (aucun secret renvoyé). */
export async function GET(request: NextRequest) {
  const brand = request.nextUrl.searchParams.get("brand") ?? "";
  const name = request.nextUrl.searchParams.get("name") ?? "";
  const hasKey = Boolean(process.env.SERPAPI_KEY ?? process.env.SERAPI_KEY);
  const test = request.nextUrl.searchParams.get("test");
  if (test) {
    const steps: Record<string, unknown> = {};
    try {
      const res = await fetch(test, { headers: { "User-Agent": "Mozilla/5.0 (Olfactory, application personnelle)" }, signal: AbortSignal.timeout(12000) });
      steps.status = res.status;
      steps.type = res.headers.get("content-type");
      const buf = Buffer.from(await res.arrayBuffer());
      steps.bytes = buf.length;
      const out = await prepareBottle(buf);
      steps.webp = out.length;
      const admin = createCatalogAdminClient();
      const up = await admin!.storage.from("bottles").upload(`debug/${Date.now()}.webp`, out, { contentType: "image/webp", upsert: true });
      steps.upload = up.error ? up.error.message : "ok";
      if (up.error) {
        const b = await admin!.storage.createBucket("bottles", { public: true });
        steps.createBucket = b.error ? b.error.message : "ok";
      }
    } catch (e) {
      steps.error = (e as Error).message;
    }
    return NextResponse.json(steps);
  }
  try {
    const results = await searchWebImages(`${brand} ${name} EDP flacon parfum`);
    const pick = results ? pickWebImage(results, { brand, name, concentration: "EDP" }) : null;
    return NextResponse.json({ hasKey, count: results?.length ?? null, pick, top: results?.slice(0, 8).map((r) => ({ t: r.title, s: r.source, u: r.url.slice(0, 120), w: r.width, h: r.height })) });
  } catch (e) {
    return NextResponse.json({ hasKey, error: (e as Error).message });
  }
}
