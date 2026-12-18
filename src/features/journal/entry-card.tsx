import Link from "next/link";
import { BottleImage } from "@/features/discover/bottle-image";
import { frDate } from "@/lib/form";
import { SEASONS } from "./constants";
import type { JournalEntry } from "./queries";

export function RatingBadge({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-muted">non noté</span>;
  return (
    <span className="tabular font-serif text-2xl font-semibold leading-none">
      {value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}
      <span className="text-xs font-normal text-muted"> /10</span>
    </span>
  );
}

export function EntryCard({ e }: { e: JournalEntry }) {
  const incomplete = e.overall_rating === null || (!e.comment && !Object.keys(e.ratings).length);
  return (
    <Link href={`/journal/${e.id}`} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-4 py-3 hover:bg-surface-muted/50">
      <BottleImage src={e.fragrance.imageUrl} alt="" sizes="56px" className="rounded-lg" />
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-[0.14em] text-muted">{e.fragrance.brand}</span>
        <span className="block truncate font-serif text-lg font-semibold">{e.fragrance.name}</span>
        <span className="block truncate text-xs text-muted">
          {[frDate(e.tested_on), e.place, e.season ? SEASONS[e.season] : null, e.owned ? "possédé" : null].filter(Boolean).join(" · ")}
          {incomplete ? <span className="text-accent"> · à compléter</span> : null}
        </span>
      </span>
      <RatingBadge value={e.overall_rating} />
    </Link>
  );
}
