import Link from "next/link";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { toggleWishFromFragrance } from "@/features/wishlist/actions";
import { isWished } from "@/features/wishlist/queries";
import { cn } from "@/lib/utils";

/** Actions personnelles sur une fiche : journal, collection, wishlist — et ce que tu en sais déjà. */
export async function FragranceActions({ id, slug }: { id: string; slug: string }) {
  const supabase = await createClient();
  const db = supabase.schema("user_data");
  const [wished, { data: owned }, { data: entries }] = await Promise.all([
    isWished(id),
    db.from("collection_items").select("id, size_ml").eq("fragrance_id", id).eq("status", "owned"),
    db.from("journal_entries").select("id, overall_rating, tested_on").eq("fragrance_id", id).order("tested_on", { ascending: false }),
  ]);
  const last = entries?.[0];

  return (
    <div className="mt-6">
      <div className="grid grid-cols-2 gap-2.5">
        <Button asChild size="lg" className="col-span-2">
          <Link href={`/journal/new?fragrance=${id}`}>Noter un essai</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href={`/collection/new?fragrance=${id}`}>Dans ma collection</Link>
        </Button>
        <form action={toggleWishFromFragrance.bind(null, id, slug)} className="contents">
          <Button type="submit" variant={wished ? "primary" : "secondary"} aria-pressed={wished} className={cn(wished && "italic")}>
            {wished ? "En envie ✓" : "En envie"}
          </Button>
        </form>
      </div>
      {owned?.length || last ? (
        <p className="mt-3 text-sm text-muted">
          {owned?.length ? (
            <Link href={`/collection/${owned[0].id}`} className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
              Dans ta collection{owned[0].size_ml ? ` (${Number(owned[0].size_ml)} ml)` : ""}
            </Link>
          ) : null}
          {owned?.length && last ? " · " : null}
          {last ? (
            <Link href={`/journal/${last.id}`} className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
              {entries!.length > 1 ? `${entries!.length} essais` : "Testé"}
              {last.overall_rating !== null ? `, dernière note ${Number(last.overall_rating).toLocaleString("fr-FR")}/10` : ""}
            </Link>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
