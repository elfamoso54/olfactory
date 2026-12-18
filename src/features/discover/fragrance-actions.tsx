import Link from "next/link";
import { Columns2, Gem, Heart, PenLine } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { toggleWishFromFragrance } from "@/features/wishlist/actions";
import { isWished } from "@/features/wishlist/queries";
import { cn } from "@/lib/utils";

const tile =
  "flex h-[72px] flex-col items-center justify-center gap-1.5 rounded-[2px] border text-[11px] font-semibold uppercase tracking-[0.12em] transition-[border-color,background-color,color,transform] duration-200 active:scale-[0.97]";

/** Actions personnelles sur une fiche, et ce que tu en sais déjà. */
export async function FragranceActions({ id, slug }: { id: string; slug: string }) {
  const supabase = await createClient();
  const db = supabase.schema("user_data");
  const [wished, { data: owned }, { data: entries }] = await Promise.all([
    isWished(id),
    db.from("collection_items").select("id, size_ml").eq("fragrance_id", id).eq("status", "owned"),
    db.from("journal_entries").select("id, overall_rating, tested_on").eq("fragrance_id", id).order("tested_on", { ascending: false }),
  ]);
  const last = entries?.[0];
  const ownedItem = owned?.[0];

  return (
    <div className="mt-8">
      <Link
        href={`/journal/new?fragrance=${id}`}
        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[2px] bg-accent text-[12px] font-semibold uppercase tracking-[0.16em] text-accent-foreground transition hover:brightness-110 active:scale-[0.99]"
      >
        <PenLine className="size-4" strokeWidth={1.5} /> Noter un essai
      </Link>
      <div className="mt-2.5 grid grid-cols-3 gap-2.5">
        <Link
          href={ownedItem ? `/collection/${ownedItem.id}` : `/collection/new?fragrance=${id}`}
          className={cn(tile, ownedItem ? "border-foreground bg-foreground text-background" : "border-border-strong hover:border-foreground")}
        >
          <Gem className="size-[18px]" strokeWidth={1.4} />
          {ownedItem ? "Possédé" : "Collection"}
        </Link>
        <form action={toggleWishFromFragrance.bind(null, id, slug)} className="contents">
          <button type="submit" aria-pressed={wished} className={cn(tile, wished ? "border-accent bg-accent-soft text-accent" : "border-border-strong hover:border-foreground")}>
            <Heart className={cn("size-[18px]", wished && "fill-current")} strokeWidth={1.4} />
            {wished ? "En envie" : "Envie"}
          </button>
        </form>
        <Link href={`/compare?a=${slug}`} className={cn(tile, "border-border-strong hover:border-foreground")}>
          <Columns2 className="size-[18px]" strokeWidth={1.4} />
          Comparer
        </Link>
      </div>
      {ownedItem || last ? (
        <p className="mt-4 text-sm text-muted">
          {ownedItem ? <>Dans ta collection{ownedItem.size_ml ? ` (${Number(ownedItem.size_ml)} ml)` : ""}</> : null}
          {ownedItem && last ? " · " : null}
          {last ? (
            <Link href={`/journal/${last.id}`} className="text-foreground underline decoration-border-strong underline-offset-4 hover:decoration-accent">
              {entries!.length > 1 ? `${entries!.length} essais` : "Testé"}
              {last.overall_rating !== null ? `, dernière note ${Number(last.overall_rating).toLocaleString("fr-FR")}/10` : ""}
            </Link>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
