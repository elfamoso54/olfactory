import { type NextRequest, NextResponse } from "next/server";
import { searchCatalog } from "@/lib/catalog/service";
import { getUserId } from "@/lib/supabase/server";

/** Recherche pour le sélecteur de parfum (appelée depuis le navigateur, réponse sans secret). */
export async function GET(request: NextRequest) {
  if (!(await getUserId())) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const result = await searchCatalog(q);
  return NextResponse.json(result, { headers: { "Cache-Control": "private, max-age=60" } });
}
