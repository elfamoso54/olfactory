import { Suspense } from "react";
import { after } from "next/server";
import { backfillImages } from "@/lib/catalog/bottle-image.server";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Stat, StatRow } from "@/components/ui/stat";
import { Skeleton } from "@/components/ui/skeleton";
import { TileGrid } from "@/features/discover/fragrance-tile";
import { budgetPrice, listWishes, sortWishes } from "@/features/wishlist/queries";
import { WishTile } from "@/features/wishlist/wish-tile";
import { eur, frDate } from "@/lib/form";

export const metadata = { title: "Envies" };

const SORTS = { priority: "Priorité", budget: "Budget", date: "Récents" } as const;

export default function WishlistPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  return (
    <>
      <PageHeader
        eyebrow="Ma sélection"
        title="Envies"
        action={
          <Button asChild size="sm">
            <Link href="/wishlist/new">
              <Plus /> Ajouter
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Wishes searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Wishes({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const { sort: s } = await searchParams;
  const sort = (s && s in SORTS ? s : "priority") as keyof typeof SORTS;
  const all = await listWishes();
  after(() => backfillImages(all.map((w) => w.fragrance_id).filter((x): x is string => Boolean(x))));
  if (!all.length) {
    return (
      <EmptyState
        icon={Heart}
        title="Aucune envie pour l'instant"
        description="Ajoute les parfums que tu aimerais acheter, avec ton prix cible. Le cœur sur chaque fiche parfum les ajoute aussi."
        action={
          <Button asChild>
            <Link href="/wishlist/new">Ajouter une envie</Link>
          </Button>
        }
      />
    );
  }

  const active = sortWishes(all.filter((w) => !w.purchased_at), sort);
  const bought = all.filter((w) => w.purchased_at);
  const priced = active.filter((w) => budgetPrice(w) !== null);
  const total = priced.reduce((sum, w) => sum + (budgetPrice(w) ?? 0), 0);

  return (
    <>
      <StatRow className="mb-10">
        <Stat label="Envies" value={active.length} />
        <Stat label="Budget" value={eur(total)} hint={priced.length < active.length ? `${active.length - priced.length} sans prix` : "prix souhaité, sinon indicatif"} />
        <Stat label="Achetées" value={bought.length} />
      </StatRow>

      <div className="mb-8">
        <Segmented label="Tri" value={sort} options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))} hrefFor={(v) => `/wishlist?sort=${v}`} />
      </div>

      {active.length ? (
        <TileGrid>
          {active.map((w, i) => (
            <WishTile key={w.id} w={w} index={i} />
          ))}
        </TileGrid>
      ) : (
        <p className="py-8 text-center text-sm text-muted">Toutes tes envies ont été achetées.</p>
      )}

      {bought.length ? (
        <section className="mt-12">
          <h2 className="mb-4 font-serif text-2xl">Déjà adoptées</h2>
          <ul className="divide-y divide-border rounded-[22px] bg-surface-muted px-4">
            {bought.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="min-w-0 truncate">
                  {w.fragrance.name} <span className="text-muted">· {w.fragrance.brand}</span>
                </span>
                {w.collection_item_id ? (
                  <Link href={`/collection/${w.collection_item_id}`} className="shrink-0 text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
                    le {frDate(w.purchased_at)}
                  </Link>
                ) : (
                  <span className="shrink-0 text-muted">le {frDate(w.purchased_at)}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
