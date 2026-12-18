import { type NextRequest, NextResponse } from "next/server";
import { searchWebImages } from "@/lib/catalog/bottle-image.server";
import { pickWebImage } from "@/lib/catalog/bottle-match";

/** TEMPORAIRE : diagnostic de la recherche de photos (aucun secret renvoyé). */
export async function GET(request: NextRequest) {
  const brand = request.nextUrl.searchParams.get("brand") ?? "";
  const name = request.nextUrl.searchParams.get("name") ?? "";
  const hasKey = Boolean(process.env.SERPAPI_KEY ?? process.env.SERAPI_KEY);
  try {
    const results = await searchWebImages(`${brand} ${name} EDP flacon parfum`);
    const pick = results ? pickWebImage(results, { brand, name, concentration: "EDP" }) : null;
    return NextResponse.json({ hasKey, count: results?.length ?? null, pick, top: results?.slice(0, 8).map((r) => ({ t: r.title, s: r.source, u: r.url.slice(0, 120), w: r.width, h: r.height })) });
  } catch (e) {
    return NextResponse.json({ hasKey, error: (e as Error).message });
  }
}
