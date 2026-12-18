import Link from "next/link";
import { Columns2, Gem, Heart, PenLine } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { toggleWishFromFragrance } from "@/features/wishlist/actions";
import { isWished } from "@/features/wishlist/queries";
import { cn } from "@/lib/utils";

const tile =
  "flex h-[68px] flex-col items-center justify-center gap-1 rounded-[18px] text-[12px] font-medium transition-[background-color,color,transform] duration-200 active:scale-[0.96]";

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
        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-foreground text-[16px] font-medium text-background transition hover:opacity-85 active:scale-[0.98]"
      >
        <PenLine className="size-[18px]" strokeWidth={1.75} /> Noter un essai
      </Link>
      <div className="mt-2.5 grid grid-cols-3 gap-2.5">
        <Link
          href={ownedItem ? `/collection/${ownedItem.id}` : `/collection/new?fragrance=${id}`}
          className={cn(tile, ownedItem ? "bg-foreground text-background" : "bg-surface-strong/70 hover:bg-surface-strong")}
        >
          <Gem className="size-[18px]" strokeWidth={1.6} />
          {ownedItem ? "Possédé" : "Collection"}
        </Link>
        <form action={toggleWishFromFragrance.bind(null, id, slug)} className="contents">
          <button type="submit" aria-pressed={wished} className={cn(tile, wished ? "bg-[#ff2d55]/10 text-[#ff2d55]" : "bg-surface-strong/70 hover:bg-surface-strong")}>
            <Heart className={cn("size-[18px]", wished && "fill-current")} strokeWidth={1.6} />
            {wished ? "En envie" : "Envie"}
          </button>
        </form>
        <Link href={`/compare?a=${slug}`} className={cn(tile, "bg-surface-strong/70 hover:bg-surface-strong")}>
          <Columns2 className="size-[18px]" strokeWidth={1.6} />
          Comparer
        </Link>
      </div>
      {ownedItem || last ? (
        <p className="mt-4 text-sm text-muted">
          {ownedItem ? <>Dans ta collection{ownedItem.size_ml ? ` (${Number(ownedItem.size_ml)} ml)` : ""}</> : null}
          {ownedItem && last ? " · " : null}
          {last ? (
            <Link href={`/journal/${last.id}`} className="text-[#0066cc] hover:underline dark:text-[#2997ff]">
              {entries!.length > 1 ? `${entries!.length} essais` : "Testé"}
              {last.overall_rating !== null ? `, dernière note ${Number(last.overall_rating).toLocaleString("fr-FR")}/10` : ""}
            </Link>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
