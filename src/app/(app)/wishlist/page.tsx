import { Suspense } from "react";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Stat } from "@/components/ui/stat";
import { Skeleton } from "@/components/ui/skeleton";
import { BottleImage } from "@/features/discover/bottle-image";
import { budgetPrice, listWishes, sortWishes, type Wish } from "@/features/wishlist/queries";
import { eur, frDate } from "@/lib/form";

export const metadata = { title: "Wishlist" };

const SORTS = { priority: "Priorité", budget: "Budget", date: "Récents" } as const;
const PRIORITY = { 1: "Haute", 2: "Moyenne", 3: "Un jour" } as const;

export default function WishlistPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  return (
    <>
      <PageHeader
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
      <section className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Envies" value={active.length} />
        <Stat label="Budget total" value={eur(total)} hint={priced.length < active.length ? `${active.length - priced.length} sans prix` : "prix souhaité, sinon indicatif"} />
        <Stat label="Achetées" value={bought.length} />
      </section>

      <div className="mb-4">
        <Segmented label="Tri" value={sort} options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))} hrefFor={(v) => `/wishlist?sort=${v}`} />
      </div>

      {active.length ? (
        <ul className="divide-y divide-border border-y border-border">
          {active.map((w) => (
            <WishRow key={w.id} w={w} />
          ))}
        </ul>
      ) : (
        <p className="py-8 text-center text-sm text-muted">Toutes tes envies ont été achetées.</p>
      )}

      {bought.length ? (
        <section className="mt-12">
          <h2 className="mb-3 section-title">Achetées</h2>
          <ul className="divide-y divide-border border-y border-border">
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

function WishRow({ w }: { w: Wish }) {
  const f = w.fragrance;
  const buy = new URLSearchParams({ wish: w.id });
  if (w.fragrance_id) buy.set("fragrance", w.fragrance_id);
  if (w.manual_fragrance_id) buy.set("manual", w.manual_fragrance_id);
  const price = budgetPrice(w);
  if (price !== null) buy.set("price", String(price));

  return (
    <li className="grid grid-cols-[4rem_1fr] gap-4 py-4">
      <BottleImage src={f.imageUrl} alt={f.name} sizes="64px" />
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/wishlist/${w.id}`} className="min-w-0">
            <span className="block text-[11px] uppercase tracking-[0.14em] text-muted">{f.brand}</span>
            <span className="block truncate font-serif text-lg font-normal">{f.name}</span>
          </Link>
          <span className={w.priority === 1 ? "shrink-0 text-xs font-semibold" : "shrink-0 text-xs text-muted"}>{PRIORITY[w.priority]}</span>
        </div>
        <p className="tabular mt-1 text-xs text-muted">
          {w.indicative_price !== null ? `Indicatif ${eur(w.indicative_price)}` : "Prix indicatif non renseigné"}
          {w.target_price !== null ? ` · Souhaité ${eur(w.target_price)}` : ""}
          {` · ajouté le ${frDate(w.created_at)}`}
        </p>
        {w.comment ? <p className="mt-1 line-clamp-2 text-sm">{w.comment}</p> : null}
        <Link href={`/collection/new?${buy}`} className="mt-2 inline-block text-sm text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
          Je l&apos;ai acheté → ajouter à ma collection
        </Link>
      </div>
    </li>
  );
}
