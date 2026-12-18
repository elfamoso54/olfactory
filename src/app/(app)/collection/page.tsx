import { Suspense } from "react";
import Link from "next/link";
import { Gem, LayoutGrid, List, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Breakdown, Stat } from "@/components/ui/stat";
import { Skeleton } from "@/components/ui/skeleton";
import { FragranceTile } from "@/features/discover/fragrance-tile";
import { listCollection } from "@/features/collection/queries";
import { computeCollectionStats, SORTS, sortRows, type SortKey } from "@/features/collection/stats";
import { eur, frDate } from "@/lib/form";

export const metadata = { title: "Collection" };

type Params = { view?: string; sort?: string; status?: string };
const STATUS_LABEL = { owned: "Possédés", finished: "Terminés", sold: "Revendus", all: "Tous" } as const;

export default function CollectionPage({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <>
      <PageHeader
        eyebrow="My Collection"
        title="Mon dressing"
        action={
          <Button asChild size="sm">
            <Link href="/collection/new">
              <Plus /> Ajouter
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Collection searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Collection({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const view = params.view === "list" ? "list" : "grid";
  const sort = (params.sort && params.sort in SORTS ? params.sort : "date") as SortKey;
  const status = (params.status && params.status in STATUS_LABEL ? params.status : "owned") as keyof typeof STATUS_LABEL;
  const all = await listCollection();

  if (!all.length) {
    return (
      <EmptyState
        icon={Gem}
        title="Ta collection est vide"
        description="Ajoute tes flacons pour suivre leur valeur, leur niveau et tes habitudes."
        action={
          <Button asChild>
            <Link href="/collection/new">Ajouter un flacon</Link>
          </Button>
        }
      />
    );
  }

  const stats = computeCollectionStats(all);
  const rows = sortRows(status === "all" ? all : all.filter((r) => r.status === status), sort);
  const href = (patch: Params) => {
    const q = new URLSearchParams({ view, sort, status, ...patch });
    return `/collection?${q}`;
  };

  return (
    <>
      <section aria-label="Tableau de bord" className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Flacons possédés" value={stats.count} />
        <Stat label="Valeur totale" value={eur(stats.totalValue)} hint={stats.pricedCount < stats.count ? `${stats.count - stats.pricedCount} sans prix` : undefined} />
        <Stat label="Prix moyen" value={eur(stats.averagePrice)} />
        <Stat label="Marques" value={stats.byBrand.length} />
        <div className="col-span-2">
          <Breakdown title="Par marque" items={stats.byBrand} />
        </div>
        <div className="col-span-2">
          <Breakdown title="Par famille olfactive" items={stats.byFamily} />
        </div>
        {stats.mostExpensive.length ? (
          <MiniList title="Les plus chers" items={stats.mostExpensive.map((r) => ({ id: r.id, name: r.name, brand: r.brand, right: eur(r.price) }))} />
        ) : null}
        {stats.latest.length ? (
          <MiniList title="Derniers achats" items={stats.latest.map((r) => ({ id: r.id, name: r.name, brand: r.brand, right: frDate(r.purchased_on) }))} />
        ) : null}
      </section>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented label="Statut" value={status} options={Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))} hrefFor={(v) => href({ status: v })} />
        <div className="flex items-center gap-3">
          <Segmented label="Tri" value={sort} options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))} hrefFor={(v) => href({ sort: v })} />
          <Segmented
            label="Affichage"
            value={view}
            options={[
              { value: "grid", label: <LayoutGrid className="size-3.5" aria-label="Grille" /> },
              { value: "list", label: <List className="size-3.5" aria-label="Liste" /> },
            ]}
            hrefFor={(v) => href({ view: v })}
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">Aucun flacon dans cette catégorie.</p>
      ) : view === "grid" ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {rows.map((r) => (
            <li key={r.id}>
              <FragranceTile
                href={`/collection/${r.id}`}
                name={r.name}
                brand={r.brand}
                imageUrl={r.fragrance.imageUrl}
                meta={[r.size_ml ? `${r.size_ml} ml` : null, r.remaining_pct !== null ? `${r.remaining_pct} % restant` : null].filter(Boolean).join(" · ") || null}
              />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/collection/${r.id}`} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 py-3 hover:bg-surface-muted/50 sm:grid-cols-[2fr_1fr_1fr_auto]">
                <span className="min-w-0">
                  <span className="block text-[11px] uppercase tracking-[0.14em] text-muted">{r.brand}</span>
                  <span className="block truncate font-serif text-lg font-semibold">{r.name}</span>
                </span>
                <span className="tabular self-center text-right text-sm sm:order-last">{eur(r.price)}</span>
                <span className="self-center text-xs text-muted">{[r.size_ml ? `${r.size_ml} ml` : null, r.concentration].filter(Boolean).join(" · ") || "—"}</span>
                <span className="self-center text-xs text-muted">{r.family ?? "Famille non renseignée"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function MiniList({ title, items }: { title: string; items: { id: string; name: string; brand: string; right: string }[] }) {
  return (
    <div className="col-span-2 rounded-[var(--radius-card)] border border-border bg-surface p-4">
      <p className="mb-2 text-xs text-muted">{title}</p>
      <ul className="space-y-1.5">
        {items.map((i) => (
          <li key={i.id}>
            <Link href={`/collection/${i.id}`} className="flex justify-between gap-3 text-sm hover:text-accent">
              <span className="truncate">
                {i.name} <span className="text-muted">· {i.brand}</span>
              </span>
              <span className="tabular shrink-0 text-muted">{i.right}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
