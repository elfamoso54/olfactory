import Link from "next/link";
import { Gem, Heart, NotebookPen } from "lucide-react";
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
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm">
          <Link href={`/journal/new?fragrance=${id}`}>
            <NotebookPen /> Noter un essai
          </Link>
        </Button>
        <Button asChild size="sm" variant="secondary">
          <Link href={`/collection/new?fragrance=${id}`}>
            <Gem /> Ajouter à ma collection
          </Link>
        </Button>
        <form action={toggleWishFromFragrance.bind(null, id, slug)}>
          <Button type="submit" size="sm" variant="secondary" aria-pressed={wished}>
            <Heart className={cn(wished && "fill-accent text-accent")} /> {wished ? "Dans ma wishlist" : "Wishlist"}
          </Button>
        </form>
      </div>
      {owned?.length || last ? (
        <p className="mt-3 text-sm text-muted">
          {owned?.length ? (
            <Link href={`/collection/${owned[0].id}`} className="text-accent underline-offset-4 hover:underline">
              Dans ta collection{owned[0].size_ml ? ` (${Number(owned[0].size_ml)} ml)` : ""}
            </Link>
          ) : null}
          {owned?.length && last ? " · " : null}
          {last ? (
            <Link href={`/journal/${last.id}`} className="text-accent underline-offset-4 hover:underline">
              {entries!.length > 1 ? `${entries!.length} essais` : "Testé"}
              {last.overall_rating !== null ? `, dernière note ${Number(last.overall_rating).toLocaleString("fr-FR")}/10` : ""}
            </Link>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
