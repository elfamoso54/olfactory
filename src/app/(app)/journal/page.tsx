import { Suspense } from "react";
import { after } from "next/server";
import { backfillImages } from "@/lib/catalog/bottle-image.server";
import Link from "next/link";
import { Footprints, NotebookPen, Plus, SlidersHorizontal } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EntryCard } from "@/features/journal/entry-card";
import { listJournal } from "@/features/journal/queries";
import { activeFilterCount, applyFilters, parseFilters, type JournalFilters } from "@/features/journal/filters";
import { MEDIUMS, SEASONS } from "@/features/journal/constants";

export const metadata = { title: "Journal" };

type Params = Record<string, string | undefined>;

export default function JournalPage({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <>
      <PageHeader
        eyebrow="Scent journal"
        title="Journal"
        action={
          <Button asChild size="sm">
            <Link href="/journal/new">
              <Plus /> Noter
            </Link>
          </Button>
        }
      />
      <Link href="/journal/walks" className="group mb-10 flex items-center justify-between gap-4 rounded-[22px] bg-[linear-gradient(150deg,#2c2c2e_0%,#1d1d1f_55%,#3a2f28_100%)] px-6 py-6 text-[#f5f5f7] transition-transform hover:-translate-y-0.5">
        <span className="flex items-center gap-4">
          <Footprints className="size-6 opacity-80" strokeWidth={1.1} aria-hidden />
          <span>
            <span className="block font-serif text-2xl">Balades olfactives</span>
            <span className="mt-0.5 block text-xs opacity-70">Une tournée de parfumeries, tous tes essais réunis.</span>
          </span>
        </span>
        <span aria-hidden className="text-xl transition-transform group-hover:translate-x-1">→</span>
      </Link>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Entries searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Entries({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const all = await listJournal();
  after(() => backfillImages(all.map((e) => e.fragrance_id).filter((x): x is string => Boolean(x))));
  if (!all.length) {
    return (
      <EmptyState
        icon={NotebookPen}
        title="Ton carnet est vide"
        description="Chaque parfum testé, même non acheté, a sa place ici. Une note suffit pour commencer."
        action={
          <Button asChild>
            <Link href="/journal/new">Noter un essai</Link>
          </Button>
        }
      />
    );
  }

  const filters = parseFilters(params);
  const rows = applyFilters(all, filters);
  const n = activeFilterCount(filters);
  const brands = [...new Set(all.map((e) => e.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  const families = [...new Set(all.map((e) => e.family).filter((x): x is string => Boolean(x)))].sort();
  const occasions = [...new Set(all.map((e) => e.occasion).filter((x): x is string => Boolean(x)))].sort();

  return (
    <>
      <FilterPanel filters={filters} count={n} brands={brands} families={families} occasions={occasions} />
      <p className="mb-4 mt-8 text-sm text-muted">
        {rows.length} découverte{rows.length > 1 ? "s" : ""}
        {n ? ` sur ${all.length}` : ""}
      </p>
      {rows.length ? (
        <ul className="space-y-2">
          {rows.map((e, i) => (
            <li key={e.id} className="animate-rise" style={{ "--i": i } as React.CSSProperties}>
              <EntryCard e={e} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-10 text-center text-sm text-muted">Aucune découverte ne correspond à ces filtres.</p>
      )}
    </>
  );
}

function FilterPanel({ filters: f, count, brands, families, occasions }: { filters: JournalFilters; count: number; brands: string[]; families: string[]; occasions: string[] }) {
  return (
    <details className="group rounded-[22px] border border-border bg-surface" open={count > 0}>
      <summary className="flex h-14 cursor-pointer list-none items-center justify-between px-5 text-sm">
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="size-4" aria-hidden /> Filtres
        </span>
        {count ? <span className="flex size-6 items-center justify-center rounded-full bg-accent text-xs text-accent-foreground">{count}</span> : <span className="text-xs text-muted transition-transform group-open:rotate-180">⌄</span>}
      </summary>
      <form action="/journal" className="grid grid-cols-2 gap-3 px-5 pb-5 sm:grid-cols-3">
        <Select name="min" defaultValue={f.minRating?.toString() ?? ""} aria-label="Note minimale">
          <option value="">Toutes les notes</option>
          {[9, 8, 7, 6, 5].map((v) => (
            <option key={v} value={v}>
              {v}+ /10
            </option>
          ))}
        </Select>
        <Select name="brand" defaultValue={f.brand ?? ""} aria-label="Marque">
          <option value="">Toutes les marques</option>
          {brands.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </Select>
        <Select name="family" defaultValue={f.family ?? ""} aria-label="Famille olfactive">
          <option value="">Toutes les familles</option>
          {families.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </Select>
        <Select name="season" defaultValue={f.season ?? ""} aria-label="Saison">
          <option value="">Toutes saisons</option>
          {Object.entries(SEASONS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
        <Select name="occasion" defaultValue={f.occasion ?? ""} aria-label="Occasion">
          <option value="">Toutes occasions</option>
          {occasions.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </Select>
        <Select name="medium" defaultValue={f.medium ?? ""} aria-label="Type de test">
          <option value="">Peau ou mouillette</option>
          {Object.entries(MEDIUMS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
        <Select name="longevity" defaultValue={f.minLongevity?.toString() ?? ""} aria-label="Tenue minimale">
          <option value="">Toute tenue</option>
          {[8, 6, 4].map((v) => (
            <option key={v} value={v}>
              Tenue {v}+
            </option>
          ))}
        </Select>
        <Select name="sillage" defaultValue={f.minSillage?.toString() ?? ""} aria-label="Sillage minimal">
          <option value="">Tout sillage</option>
          {[8, 6, 4].map((v) => (
            <option key={v} value={v}>
              Sillage {v}+
            </option>
          ))}
        </Select>
        <Select name="owned" defaultValue={f.owned ?? ""} aria-label="Possédé">
          <option value="">Possédé ou non</option>
          <option value="yes">Possédés</option>
          <option value="no">Non possédés</option>
        </Select>
        <Input type="date" name="from" defaultValue={f.from ?? ""} aria-label="Depuis le" />
        <Input type="date" name="to" defaultValue={f.to ?? ""} aria-label="Jusqu'au" />
        <div className="col-span-2 flex gap-2 sm:col-span-3">
          <Button type="submit" size="sm">
            Appliquer
          </Button>
          {count ? (
            <Button asChild variant="ghost" size="sm">
              <Link href="/journal">Effacer</Link>
            </Button>
          ) : null}
        </div>
      </form>
    </details>
  );
}
