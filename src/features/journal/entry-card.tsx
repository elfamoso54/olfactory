import Link from "next/link";
import { BottleImage } from "@/features/discover/bottle-image";
import { frDate } from "@/lib/form";
import { cn } from "@/lib/utils";
import { SEASONS } from "./constants";
import type { JournalEntry } from "./queries";

export function RatingBadge({ value, className }: { value: number | null; className?: string }) {
  if (value === null) return <span className={cn("text-xs italic text-muted", className)}>non noté</span>;
  return (
    <span className={cn("tabular flex items-baseline gap-0.5 font-serif leading-none", className)}>
      <span className={cn("text-[1.9rem]", value >= 8 ? "text-accent" : "text-foreground")}>{value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}</span>
      <span className="text-xs text-muted">/10</span>
    </span>
  );
}

export function EntryCard({ e }: { e: JournalEntry }) {
  const incomplete = e.overall_rating === null || (!e.comment && !Object.keys(e.ratings).length);
  return (
    <Link href={`/journal/${e.id}`} className="group grid grid-cols-[4.5rem_1fr_auto] items-center gap-4 rounded-[2px] bg-surface p-2.5 pr-4 transition-shadow duration-300 hover:shadow-soft">
      <BottleImage src={e.fragrance.imageUrl} alt="" name={e.fragrance.name} brand={e.fragrance.brand} label="mono" sizes="72px" />
      <span className="min-w-0">
        <span className="eyebrow block truncate text-muted">{e.fragrance.brand}</span>
        <span className="mt-0.5 block truncate font-serif text-lg group-hover:text-accent">{e.fragrance.name}</span>
        <span className="mt-0.5 block truncate text-xs text-muted">
          {[frDate(e.tested_on), e.place, e.season ? SEASONS[e.season] : null, e.owned ? "possédé" : null].filter(Boolean).join(" · ")}
        </span>
        {e.comment ? <span className="mt-1 hidden truncate font-serif text-[13px] italic text-muted sm:block">« {e.comment} »</span> : null}
        {incomplete ? <span className="mt-1 inline-block rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">À compléter</span> : null}
      </span>
      <RatingBadge value={e.overall_rating} />
    </Link>
  );
}
