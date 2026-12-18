import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Search, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { DataMissing } from "@/components/ui/data-missing";
import { BottleImage } from "@/features/discover/bottle-image";
import { FragranceTile, TileGrid } from "@/features/discover/fragrance-tile";
import { Chips } from "@/features/discover/note-pyramid";
import { getFragranceBySlug, listCatalog, type FragranceDetail } from "@/features/discover/queries";
import { tGender } from "@/features/discover/labels";

export const metadata = { title: "Comparer" };

type Params = { a?: string; b?: string; q?: string };

export default function ComparePage({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Compare searchParams={searchParams} />
    </Suspense>
  );
}

async function Compare({ searchParams }: { searchParams: Promise<Params> }) {
  const { a, b, q = "" } = await searchParams;
  if (!a) return <Picker a={null} q={q} />;
  const [fa, fb] = await Promise.all([getFragranceBySlug(a), b ? getFragranceBySlug(b) : null]);
  if (!fa) notFound();
  if (!fb) return <Picker a={fa} q={q} />;

  const notesOf = (f: FragranceDetail) => new Set([...f.notes.top, ...f.notes.heart, ...f.notes.base, ...f.notes.flat].map((n) => n.toLowerCase()));
  const na = notesOf(fa);
  const nb = notesOf(fb);
  const shared = new Set([...na].filter((n) => nb.has(n)));
  const accA = new Set(fa.accords.map((x) => x.name.toLowerCase()));
  const sharedAccords = fb.accords.map((x) => x.name).filter((n) => accA.has(n.toLowerCase()));

  const rows: [string, (f: FragranceDetail) => React.ReactNode][] = [
    ["Concentration", (f) => f.concentration ?? <DataMissing />],
    ["Lancement", (f) => f.year ?? <DataMissing />],
    ["Famille", (f) => f.family ?? <DataMissing />],
    ["Parfumeur", (f) => (f.perfumers.length ? f.perfumers.join(", ") : <DataMissing />)],
    ["Genre", (f) => tGender(f.gender) ?? <DataMissing />],
    ["Tenue (sur 5)", (f) => f.community?.longevity ?? <DataMissing />],
    ["Sillage (sur 5)", (f) => f.community?.projection ?? <DataMissing />],
  ];

  return (
    <>
      <Link href={`/fragrance/${fa.slug}`} className="-mt-2 mb-4 inline-flex h-10 items-center gap-1.5 text-[13px] text-muted hover:text-foreground">
        <ArrowLeft className="size-4" strokeWidth={1.5} /> Retour à la fiche
      </Link>
      <PageHeader eyebrow="Comparer" title="Face à face" />

      <div className="grid grid-cols-2 gap-4 md:gap-10">
        {[fa, fb].map((f, i) => (
          <div key={f.slug} className="min-w-0">
            <Link href={`/fragrance/${f.slug}`} className="group block">
              <BottleImage src={f.imageUrl} alt={f.name} name={f.name} brand={f.brand} sizes="(min-width: 768px) 40vw, 50vw" />
              <p className="eyebrow mt-4 truncate text-accent">{f.brand}</p>
              <p className="mt-1 font-serif text-xl leading-tight group-hover:text-accent md:text-3xl">{f.name}</p>
            </Link>
            {i === 1 ? (
              <Link href={`/compare?a=${fa.slug}`} className="mt-2 inline-flex items-center gap-1 text-xs text-muted hover:text-foreground">
                <X className="size-3" /> Changer
              </Link>
            ) : null}
          </div>
        ))}
      </div>

      <section className="mt-10 rounded-[2px] bg-surface-muted p-5 md:p-8">
        <p className="section-title mb-3">En commun</p>
        {shared.size || sharedAccords.length ? (
          <>
            <p className="font-serif text-2xl">
              {shared.size} note{shared.size > 1 ? "s" : ""} partagée{shared.size > 1 ? "s" : ""}
              {sharedAccords.length ? `, ${sharedAccords.length} accord${sharedAccords.length > 1 ? "s" : ""}` : ""}
            </p>
            <div className="mt-4">
              <Chips notes={[...sharedAccords, ...[...shared].map((n) => n.charAt(0).toUpperCase() + n.slice(1))]} highlight={new Set([...shared, ...sharedAccords.map((x) => x.toLowerCase())])} />
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">Aucune note ni accord en commun selon les sources.</p>
        )}
      </section>

      <dl className="mt-10 divide-y divide-border border-y border-border">
        {rows.map(([label, get]) => (
          <div key={label} className="grid grid-cols-[1fr_1fr] gap-4 py-3.5 text-sm md:grid-cols-[10rem_1fr_1fr]">
            <dt className="col-span-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted md:col-span-1 md:self-center">{label}</dt>
            <dd>{get(fa)}</dd>
            <dd>{get(fb)}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-10 grid grid-cols-2 gap-4 md:gap-10">
        {[fa, fb].map((f) => (
          <div key={f.slug}>
            <p className="section-title mb-3">Notes de {f.name}</p>
            {[...f.notes.top, ...f.notes.heart, ...f.notes.base, ...f.notes.flat].length ? (
              <Chips notes={[...new Set([...f.notes.top, ...f.notes.heart, ...f.notes.base, ...f.notes.flat])]} highlight={shared} />
            ) : (
              <DataMissing />
            )}
          </div>
        ))}
      </section>
    </>
  );
}

async function Picker({ a, q }: { a: FragranceDetail | null; q: string }) {
  const list = (await listCatalog(q, 24)).filter((f) => f.slug !== a?.slug);
  return (
    <>
      {a && (
        <Link href={`/fragrance/${a.slug}`} className="-mt-2 mb-4 inline-flex h-10 items-center gap-1.5 text-[13px] text-muted hover:text-foreground">
          <ArrowLeft className="size-4" strokeWidth={1.5} /> Retour à la fiche
        </Link>
      )}
      <PageHeader
        eyebrow={a ? "Comparer" : "Comparer · 1 sur 2"}
        title={a ? <>Comparer <em className="text-accent">{a.name}</em></> : "Deux parfums face à face"}
        description={`Choisis ${a ? "un second" : "un premier"} parfum parmi les fiches déjà consultées. Pour un autre parfum, ouvre d'abord sa fiche via la recherche.`}
      />
      <form action="/compare" className="relative mb-10">
        {a && <input type="hidden" name="a" value={a.slug} />}
        <Search className="pointer-events-none absolute left-0 top-1/2 size-[18px] -translate-y-1/2 text-muted" strokeWidth={1.5} />
        <input name="q" defaultValue={q} placeholder="Filtrer par nom ou maison" aria-label="Filtrer par nom ou maison" className="h-14 w-full border-b border-border-strong bg-transparent pl-8 text-base placeholder:text-decorative focus-visible:border-accent focus-visible:outline-none" />
      </form>
      {list.length ? (
        <TileGrid>
          {list.map((f, i) => (
            <li key={f.slug}>
              <FragranceTile href={a ? `/compare?a=${a.slug}&b=${f.slug}` : `/compare?a=${f.slug}`} name={f.name} brand={f.brand} imageUrl={f.imageUrl} meta={f.family} index={i} />
            </li>
          ))}
        </TileGrid>
      ) : (
        <p className="text-sm text-muted">Aucune fiche ne correspond. Cherche le parfum dans la recherche puis reviens.</p>
      )}
    </>
  );
}
