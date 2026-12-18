import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bookmark, BookmarkCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/field";
import { Stat } from "@/components/ui/stat";
import { Skeleton } from "@/components/ui/skeleton";
import { QuickAddForm } from "@/features/journal/quick-add-form";
import { EntryCard, RatingBadge } from "@/features/journal/entry-card";
import { listJournal } from "@/features/journal/queries";
import { getWalk } from "@/features/walks/queries";
import { walkRecap } from "@/features/walks/recap";
import { addShop, deleteWalk, endWalk, reopenWalk, saveWalkNotes, toggleRevisit } from "@/features/walks/actions";
import { frDate } from "@/lib/form";

export const metadata = { title: "Balade" };

export default function WalkPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="max-w-3xl">
      <Link href="/journal/walks" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Balades
      </Link>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Walk params={params} />
      </Suspense>
    </div>
  );
}

async function Walk({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const walk = await getWalk(id);
  if (!walk) notFound();
  const entries = await listJournal(walk.id);
  const live = !walk.ended_at;

  return (
    <>
      <header className="mb-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">
          {[frDate(walk.walked_on), walk.city].filter(Boolean).join(" · ")}
          {live ? <span className="ml-2 rounded-full bg-accent px-2 py-0.5 normal-case tracking-normal text-accent-foreground">En cours</span> : null}
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold leading-tight">{walk.name}</h1>
      </header>

      {live ? (
        <>
          <section className="mb-10 rounded-[var(--radius-card)] border border-border bg-surface p-5" aria-label="Ajouter un parfum">
            <h2 className="mb-4 font-serif text-2xl font-semibold">Parfum testé</h2>
            <QuickAddForm walkId={walk.id} shops={walk.shops.map((s) => s.name)} />
          </section>

          <section className="mb-10" aria-labelledby="shops">
            <h2 id="shops" className="mb-3 font-serif text-xl font-semibold">Parfumeries visitées</h2>
            {walk.shops.length ? <p className="mb-3 text-sm">{walk.shops.map((s) => s.name).join(" · ")}</p> : null}
            <form action={addShop.bind(null, walk.id)} className="flex gap-2">
              <Input name="shop" placeholder="Ajouter une parfumerie" aria-label="Nom de la parfumerie" />
              <Button type="submit" variant="secondary">Ajouter</Button>
            </form>
          </section>
        </>
      ) : (
        <Recap entries={entries} walkId={walk.id} />
      )}

      <section className="mb-10" aria-labelledby="tested">
        <h2 id="tested" className="mb-3 font-serif text-xl font-semibold">
          {entries.length} parfum{entries.length > 1 ? "s" : ""} testé{entries.length > 1 ? "s" : ""}
        </h2>
        {entries.length ? (
          <ul className="divide-y divide-border border-y border-border">
            {entries.map((e) => (
              <li key={e.id} className="grid grid-cols-[1fr_auto] items-center gap-2">
                <EntryCard e={e} />
                <form action={toggleRevisit.bind(null, e.id, walk.id, !e.to_revisit)}>
                  <button type="submit" className="rounded-full p-2 text-muted hover:text-accent" aria-label={e.to_revisit ? "Retirer de « à retrouver »" : "Marquer « à retrouver »"} aria-pressed={e.to_revisit}>
                    {e.to_revisit ? <BookmarkCheck className="size-5 text-accent" /> : <Bookmark className="size-5" />}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Aucun parfum pour l&apos;instant.</p>
        )}
      </section>

      <section className="mb-10" aria-labelledby="notes">
        <h2 id="notes" className="mb-3 font-serif text-xl font-semibold">Notes de la journée</h2>
        <form action={saveWalkNotes.bind(null, walk.id)} className="space-y-2">
          <Textarea name="notes" rows={4} defaultValue={walk.notes ?? ""} aria-label="Notes de la balade" />
          <Button type="submit" variant="secondary" size="sm">Enregistrer les notes</Button>
        </form>
        <p className="mt-2 text-xs text-muted">Les photos se rangent dans chaque découverte.</p>
      </section>

      <div className="flex flex-wrap gap-3 border-t border-border pt-6">
        {live ? (
          <form action={endWalk.bind(null, walk.id)}>
            <Button type="submit">Terminer et voir le récapitulatif</Button>
          </form>
        ) : (
          <form action={reopenWalk.bind(null, walk.id)}>
            <Button type="submit" variant="secondary">Rouvrir la balade</Button>
          </form>
        )}
        <form action={deleteWalk.bind(null, walk.id)}>
          <Button type="submit" variant="ghost" className="text-danger">
            Supprimer la balade
          </Button>
        </form>
      </div>
    </>
  );
}

function Recap({ entries }: { entries: Awaited<ReturnType<typeof listJournal>>; walkId: string }) {
  const r = walkRecap(entries.map((e) => ({ id: e.id, name: e.fragrance.name, brand: e.fragrance.brand, overall_rating: e.overall_rating, to_revisit: e.to_revisit })));
  return (
    <section className="mb-10" aria-labelledby="recap">
      <h2 id="recap" className="mb-4 font-serif text-2xl font-semibold">Récapitulatif</h2>
      <div className="mb-6 grid grid-cols-2 gap-3">
        <Stat label="Parfums testés" value={r.count} />
        <Stat
          label="Note moyenne"
          value={r.average === null ? "—" : r.average.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}
          hint={r.ratedCount < r.count ? `sur ${r.ratedCount} parfums notés` : undefined}
        />
      </div>
      {r.top3.length ? (
        <div className="mb-6">
          <h3 className="mb-2 text-sm font-medium">Top 3</h3>
          <ol className="space-y-2">
            {r.top3.map((e, i) => (
              <li key={e.id}>
                <Link href={`/journal/${e.id}`} className="flex items-center gap-4 rounded-xl border border-border bg-surface p-3 hover:bg-surface-muted/50">
                  <span className="font-serif text-3xl font-semibold text-accent">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] uppercase tracking-[0.14em] text-muted">{e.brand}</span>
                    <span className="block truncate font-serif text-lg font-semibold">{e.name}</span>
                  </span>
                  <RatingBadge value={e.overall_rating} />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[var(--radius-card)] border border-border bg-surface p-4">
          <h3 className="mb-2 text-sm font-medium">Meilleures découvertes (8+)</h3>
          {r.best.length ? <p className="text-sm">{r.best.map((e) => e.name).join(" · ")}</p> : <p className="text-sm text-muted">Aucune note de 8 ou plus.</p>}
        </div>
        <div className="rounded-[var(--radius-card)] border border-border bg-surface p-4">
          <h3 className="mb-2 text-sm font-medium">À retrouver</h3>
          {r.toRevisit.length ? <p className="text-sm">{r.toRevisit.map((e) => e.name).join(" · ")}</p> : <p className="text-sm text-muted">Marque un parfum avec le signet ci-dessous.</p>}
        </div>
      </div>
    </section>
  );
}
