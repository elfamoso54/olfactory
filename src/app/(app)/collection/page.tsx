import { Suspense } from "react";
import { after } from "next/server";
import { backfillImages } from "@/lib/catalog/bottle-image.server";
import Link from "next/link";
import { Gem, Heart, LayoutGrid, List, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Breakdown, Stat, StatRow } from "@/components/ui/stat";
import { Skeleton } from "@/components/ui/skeleton";
import { BottleImage } from "@/features/discover/bottle-image";
import { FragranceTile, LevelBar, TileBadge, TileGrid } from "@/features/discover/fragrance-tile";
import { listCollection } from "@/features/collection/queries";
import { listWishes } from "@/features/wishlist/queries";
import { WishTile } from "@/features/wishlist/wish-tile";
import { computeCollectionStats, SORTS, sortRows, type SortKey } from "@/features/collection/stats";
import { eur, frDate } from "@/lib/form";
import { cn } from "@/lib/utils";

export const metadata = { title: "Collection" };

type Params = { view?: string; sort?: string; status?: string; family?: string };
const STATUS_LABEL = { owned: "Possédés", wishlist: "Envies", finished: "Terminés", sold: "Revendus", all: "Tous" } as const;

export default function CollectionPage({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <>
      <PageHeader
        eyebrow="Mon dressing olfactif"
        title="Collection"
        action={
          <Button asChild size="sm">
            <Link href="/collection/new">
              <Plus /> <span className="hidden sm:inline">Ajouter un flacon</span>
              <span className="sm:hidden">Ajouter</span>
            </Link>
          </Button>
        }
      />
      <Suspense
        fallback={
          <div className="space-y-8">
            <Skeleton className="h-28 w-full" />
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="aspect-[4/5]" />
              ))}
            </div>
          </div>
        }
      >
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
  const [all, wishes] = await Promise.all([listCollection(), listWishes()]);
  const activeWishes = wishes.filter((w) => !w.purchased_at);
  after(() => backfillImages([...all.map((r) => r.fragrance_id), ...activeWishes.map((w) => w.fragrance_id)].filter((x): x is string => Boolean(x))));

  if (!all.length && !(status === "wishlist" && activeWishes.length)) {
    return (
      <EmptyState
        icon={Gem}
        title="Ton dressing est vide"
        description="Ajoute tes flacons pour suivre leur niveau, leur valeur et tes habitudes. Les photos viennent des fiches."
        action={
          <Button asChild>
            <Link href="/collection/new">Ajouter un flacon</Link>
          </Button>
        }
      />
    );
  }

  const stats = computeCollectionStats(all);
  const byStatus = status === "all" ? all : status === "wishlist" ? [] : all.filter((r) => r.status === status);
  const families = [...new Set(byStatus.map((r) => r.family).filter((x): x is string => Boolean(x)))].sort((a, b) => a.localeCompare(b, "fr"));
  const family = params.family && families.includes(params.family) ? params.family : "";
  const rows = sortRows(family ? byStatus.filter((r) => r.family === family) : byStatus, sort);
  const href = (patch: Params) => {
    const q = new URLSearchParams({ view, sort, status, ...(family ? { family } : {}), ...patch });
    if (!q.get("family")) q.delete("family");
    return `/collection?${q}`;
  };

  return (
    <>
      <StatRow className="mb-10">
        <Stat label="Flacons" value={stats.count} />
        <Stat label="Valeur" value={stats.pricedCount ? eur(stats.totalValue) : "—"} hint={stats.pricedCount < stats.count ? `${stats.count - stats.pricedCount} sans prix` : undefined} />
        <Stat label="Prix moyen" value={eur(stats.averagePrice)} />
        <Stat label="Maisons" value={stats.byBrand.length} />
      </StatRow>

      <div className="glass sticky top-[calc(3rem+env(safe-area-inset-top))] z-30 -mx-5 mb-8 space-y-3 border-b border-border/60 px-5 py-3 md:top-14 md:mx-0 md:px-0">
        <div className="flex items-center justify-between gap-3">
          <Segmented
            label="Statut"
            value={status}
            options={Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label: value === "wishlist" && activeWishes.length ? <>{label} <span className="tabular opacity-60">{activeWishes.length}</span></> : label }))}
            hrefFor={(v) => href({ status: v })}
          />
          <div className={cn("flex shrink-0 rounded-full bg-surface-strong/70 p-0.5", status === "wishlist" && "hidden")}>
            {[
              { v: "grid", Icon: LayoutGrid, l: "Grille" },
              { v: "list", Icon: List, l: "Liste" },
            ].map(({ v, Icon, l }) => (
              <Link key={v} href={href({ view: v })} scroll={false} aria-label={l} aria-current={view === v ? "true" : undefined} className={cn("flex size-8 items-center justify-center rounded-full transition-colors", view === v ? "bg-foreground text-background" : "text-muted hover:text-foreground")}>
                <Icon className="size-3.5" />
              </Link>
            ))}
          </div>
        </div>
        {status !== "wishlist" ? (
        <div className="flex items-center gap-3 overflow-hidden">
          <span className="shrink-0 text-[13px] font-semibold text-muted">Trier</span>
          <Segmented label="Tri" value={sort} options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))} hrefFor={(v) => href({ sort: v })} />
        </div>
        ) : null}
        {families.length > 1 ? (
          <div className="flex items-center gap-3 overflow-hidden">
            <span className="shrink-0 text-[13px] font-semibold text-muted">Famille</span>
            <Segmented label="Famille" value={family} options={[{ value: "", label: "Toutes" }, ...families.map((f) => ({ value: f, label: f }))]} hrefFor={(v) => href({ family: v })} />
          </div>
        ) : null}
      </div>

      {status === "wishlist" ? (
        activeWishes.length ? (
          <>
            <TileGrid>
              {activeWishes.sort((a, b) => a.priority - b.priority).map((w, i) => (
                <WishTile key={w.id} w={w} index={i} />
              ))}
            </TileGrid>
            <p className="mt-10 text-center text-[14px] text-muted">
              <Link href="/wishlist" className="text-[#0066cc] hover:underline dark:text-[#2997ff]">Gérer mes envies</Link> ·{" "}
              <Link href="/wishlist/new" className="text-[#0066cc] hover:underline dark:text-[#2997ff]">Ajouter une envie</Link>
            </p>
          </>
        ) : (
          <EmptyState icon={Heart} title="Aucune envie pour l'instant" description="Le cœur sur chaque fiche parfum ajoute une envie ici." action={<Button asChild><Link href="/wishlist/new">Ajouter une envie</Link></Button>} />
        )
      ) : rows.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted">Aucun flacon dans cette catégorie.</p>
      ) : view === "grid" ? (
        <TileGrid>
          {rows.map((r, i) => (
            <li key={r.id}>
              <FragranceTile
                href={`/collection/${r.id}`}
                name={r.name}
                brand={r.brand}
                imageUrl={r.fragrance.imageUrl}
                index={i}
                badge={r.status !== "owned" ? <TileBadge>{r.status === "finished" ? "Terminé" : "Revendu"}</TileBadge> : r.size_ml ? <TileBadge>{r.size_ml} ml</TileBadge> : null}
                meta={[r.concentration, r.price !== null ? eur(r.price) : null].filter(Boolean).join(" · ") || null}
                footer={r.remaining_pct !== null && r.status === "owned" ? <LevelBar pct={r.remaining_pct} /> : null}
              />
            </li>
          ))}
        </TileGrid>
      ) : (
        <ul className="space-y-2">
          {rows.map((r, i) => (
            <li key={r.id} className="animate-rise" style={{ "--i": i } as React.CSSProperties}>
              <Link href={`/collection/${r.id}`} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-4 rounded-[22px] bg-surface p-2.5 pr-4 transition-shadow hover:shadow-soft">
                <BottleImage src={r.fragrance.imageUrl} alt={r.name} name={r.name} brand={r.brand} label="mono" sizes="72px" />
                <span className="min-w-0">
                  <span className="eyebrow block truncate text-muted">{r.brand}</span>
                  <span className="mt-0.5 block truncate font-serif text-lg">{r.name}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">{[r.size_ml ? `${r.size_ml} ml` : null, r.concentration, r.family].filter(Boolean).join(" · ") || "—"}</span>
                  {r.remaining_pct !== null && r.status === "owned" ? <LevelBar pct={r.remaining_pct} /> : null}
                </span>
                <span className="tabular self-start pt-1 text-right font-serif text-lg">{r.price !== null ? eur(r.price) : <span className="text-sm text-muted">—</span>}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-20 grid gap-10 rounded-[22px] bg-surface-muted p-6 md:grid-cols-2 md:p-10">
        <h2 className="font-serif text-[1.9rem] leading-tight md:col-span-2">Ton dressing en détail</h2>
        <Breakdown title="Par maison" items={stats.byBrand} />
        <Breakdown title="Par famille olfactive" items={stats.byFamily} />
        {stats.mostExpensive.length ? <MiniList title="Les plus précieux" items={stats.mostExpensive.map((r) => ({ id: r.id, name: r.name, brand: r.brand, right: eur(r.price) }))} /> : null}
        {stats.latest.length ? <MiniList title="Derniers achats" items={stats.latest.map((r) => ({ id: r.id, name: r.name, brand: r.brand, right: frDate(r.purchased_on) }))} /> : null}
      </section>
    </>
  );
}

function MiniList({ title, items }: { title: string; items: { id: string; name: string; brand: string; right: string }[] }) {
  return (
    <div>
      <p className="mb-4 section-title">{title}</p>
      <ol className="space-y-3">
        {items.map((it, i) => (
          <li key={it.id}>
            <Link href={`/collection/${it.id}`} className="flex items-baseline gap-3 text-sm hover:text-accent">
              <span className="font-serif text-lg text-decorative">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">
                <span className="font-serif text-base">{it.name}</span> <span className="text-muted">· {it.brand}</span>
              </span>
              <span className="tabular shrink-0 text-muted">{it.right}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
