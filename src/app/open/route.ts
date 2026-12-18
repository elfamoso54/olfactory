import { type NextRequest, NextResponse } from "next/server";
import { ImportError, importFragrance } from "@/lib/catalog/service";

/** Ouvre une fiche fournisseur : l'importe dans le catalogue local puis redirige vers la fiche Olfactory. */
export async function GET(request: NextRequest) {
  const provider = request.nextUrl.searchParams.get("provider") ?? "";
  const id = request.nextUrl.searchParams.get("id") ?? "";
  const q = request.nextUrl.searchParams.get("q") ?? "";
  try {
    const { slug } = await importFragrance(provider, id);
    return NextResponse.redirect(new URL(`/fragrance/${slug}`, request.url));
  } catch (e) {
    const message = e instanceof ImportError ? e.message : "Impossible d'ouvrir cette fiche pour le moment.";
    const url = new URL("/search", request.url);
    if (q) url.searchParams.set("q", q);
    url.searchParams.set("error", message);
    return NextResponse.redirect(url);
  }
}
