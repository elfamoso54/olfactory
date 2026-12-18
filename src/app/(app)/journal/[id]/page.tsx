import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BottleImage } from "@/features/discover/bottle-image";
import { EntryForm } from "@/features/journal/entry-form";
import { ImpressionForm } from "@/features/journal/impression-form";
import { PhotoUpload } from "@/features/journal/photo-upload";
import { RatingBadge } from "@/features/journal/entry-card";
import { addImpression, deleteEntry, deletePhoto, updateEntry, uploadEntryPhoto } from "@/features/journal/actions";
import { getJournalEntry, listTags, otherEntriesFor } from "@/features/journal/queries";
import { MOMENTS, type Moment } from "@/features/journal/constants";
import { frDate } from "@/lib/form";

export const metadata = { title: "Découverte" };

export default function EntryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  return (
    <div className="max-w-3xl">
      <Link href="/journal" className="-mt-2 mb-4 inline-flex h-10 items-center gap-1.5 text-[13px] text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Journal
      </Link>
      <Suspense fallback={<Skeleton className="h-[32rem] w-full" />}>
        <Entry params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Entry({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const [{ id }, { new: isNew }] = await Promise.all([params, searchParams]);
  const data = await getJournalEntry(id);
  if (!data) notFound();
  const { entry: e, impressions, photos } = data;
  const [history, tags] = await Promise.all([otherEntriesFor(e), listTags()]);
  const order: Moment[] = ["first", "after_30_60", "after_hours"];
  const nextMoment = order.find((m) => !impressions.some((i) => i.moment === m)) ?? "after_hours";

  return (
    <article>
      {isNew ? (
        <p role="status" className="animate-rise mb-6 rounded-[2px] border-l-2 border-accent bg-accent-soft py-3 pl-4 text-sm">
          Découverte enregistrée. Complète-la maintenant ou plus tard.
        </p>
      ) : null}

      <header className="mb-10 grid grid-cols-[6.5rem_1fr] items-center gap-5 sm:grid-cols-[9rem_1fr_auto]">
        <BottleImage src={e.fragrance.imageUrl} alt={e.fragrance.name} name={e.fragrance.name} brand={e.fragrance.brand} label="mono" sizes="144px" />
        <div className="min-w-0">
          <p className="eyebrow text-accent">{e.fragrance.brand}</p>
          <h1 className="mt-1 font-serif text-[2rem] leading-tight sm:text-[2.6rem]">{e.fragrance.name}</h1>
          <p className="mt-1 text-sm text-muted">
            Testé le {frDate(e.tested_on)}
            {e.owned ? " · dans ta collection" : ""}
          </p>
          {e.fragrance.slug ? (
            <Link href={`/fragrance/${e.fragrance.slug}`} className="mt-1 inline-block text-sm text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
              Pyramide et fiche du parfum
            </Link>
          ) : null}
        </div>
        <RatingBadge value={e.overall_rating} className="hidden sm:flex [&>span:first-child]:text-5xl" />
      </header>

      <EntryForm entry={e} action={updateEntry.bind(null, e.id)} knownTags={tags} />

      <section className="mt-12" aria-labelledby="timeline">
        <h2 id="timeline" className="mb-1 section-title">Évolution sur la peau</h2>
        <p className="mb-4 text-xs text-muted">Note tes impressions au fil des heures : l&apos;historique est conservé.</p>
        {impressions.length ? (
          <ol className="mb-4 space-y-3 border-l border-border pl-5">
            {impressions.map((i) => (
              <li key={i.id} className="relative">
                <span className="absolute -left-[1.55rem] top-1.5 size-2.5 rounded-full border border-accent bg-background" aria-hidden />
                <p className="flex items-baseline justify-between gap-3 text-sm font-medium">
                  {MOMENTS[i.moment]}
                  {i.rating !== null ? <span className="tabular text-muted">{i.rating.toLocaleString("fr-FR")} /10</span> : null}
                </p>
                {i.text ? <p className="mt-0.5 whitespace-pre-line text-sm">{i.text}</p> : null}
                <p className="text-xs text-muted">{new Date(i.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</p>
              </li>
            ))}
          </ol>
        ) : null}
        <ImpressionForm action={addImpression.bind(null, e.id)} suggested={nextMoment} />
      </section>

      <section className="mt-12" aria-labelledby="photos">
        <h2 id="photos" className="mb-4 section-title">Photos</h2>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {photos.map((p) => (
            <li key={p.id} className="relative aspect-square overflow-hidden rounded-[2px] bg-surface-muted">
              {p.url ? <Image src={p.url} alt="Photo personnelle" fill sizes="200px" className="object-cover" unoptimized /> : null}
              <form action={deletePhoto.bind(null, e.id, p.id)} className="absolute right-1.5 top-1.5">
                <button type="submit" aria-label="Supprimer la photo" className="rounded-full bg-background/90 p-1.5 text-foreground">
                  <Trash2 className="size-3.5" />
                </button>
              </form>
            </li>
          ))}
          <li>
            <PhotoUpload action={uploadEntryPhoto.bind(null, e.id)} />
          </li>
        </ul>
      </section>

      {history.length ? (
        <section className="mt-12" aria-labelledby="history">
          <h2 id="history" className="mb-3 section-title">Autres essais de ce parfum</h2>
          <ul className="divide-y divide-border border-y border-border">
            {history.map((h) => (
              <li key={h.id}>
                <Link href={`/journal/${h.id}`} className="flex justify-between py-3 text-sm hover:opacity-70">
                  <span>{frDate(h.tested_on)}</span>
                  <span className="tabular text-muted">{h.overall_rating === null ? "non noté" : `${h.overall_rating.toLocaleString("fr-FR")} /10`}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <form action={deleteEntry.bind(null, e.id)} className="mt-12 border-t border-border pt-6">
        <Button type="submit" variant="ghost" size="sm" className="text-danger">
          Supprimer cette découverte
        </Button>
      </form>
    </article>
  );
}
