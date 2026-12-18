import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { DataMissing } from "@/components/ui/data-missing";
import { BottleImage } from "@/features/discover/bottle-image";
import { NotePyramid, Chips } from "@/features/discover/note-pyramid";
import { AccordBars } from "@/features/discover/accord-bars";
import { SourceBadge } from "@/features/discover/source-badge";
import { getFragranceBySlug, type CommunityInfo } from "@/features/discover/queries";
import { getSimilarFromProviders } from "@/lib/catalog/service";
import { FragranceActions } from "@/features/discover/fragrance-actions";
import { ensureBottleImage } from "@/lib/catalog/bottle-image.server";
import { imageOrigin } from "@/lib/catalog/bottle-store.server";
import { setBottleFromUrl, uploadBottlePhoto } from "@/features/discover/bottle-photo-actions";
import { BottlePhotoEditor } from "@/features/discover/bottle-photo-editor";
import { tGender, tOccasion, tSeason } from "@/features/discover/labels";
import { createClient } from "@/lib/supabase/server";
import { frDate } from "@/lib/form";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const f = await getFragranceBySlug((await params).slug);
  return { title: f ? `${f.name} — ${f.brand}` : "Parfum" };
}

export default async function FragrancePage({ params }: { params: Promise<{ slug: string }> }) {
  const f = await getFragranceBySlug((await params).slug);
  if (!f) notFound();
  const supabase = await createClient();
  const [similar, foundImage, { data: myEntries }] = await Promise.all([
    getSimilarFromProviders(f.sources),
    f.imageUrl ? Promise.resolve(f.imageUrl) : ensureBottleImage({ id: f.id, brand: f.brand, name: f.name, concentration: f.concentration }),
    supabase.schema("user_data").from("journal_entries").select("id, overall_rating, tested_on, comment, place").eq("fragrance_id", f.id).order("tested_on", { ascending: false }).limit(5),
  ]);
  const imageUrl = f.imageUrl ?? foundImage;
  const origin = imageOrigin(imageUrl);

  const meta = [f.concentration, f.year, tGender(f.gender)].filter(Boolean).join("  ·  ");
  const facts: [string, React.ReactNode][] = [
    ["Maison", f.brand],
    ["Concentration", f.concentration ?? <DataMissing />],
    ["Lancement", f.year ?? <DataMissing />],
    ["Parfumeur", f.perfumers.length ? f.perfumers.join(", ") : <DataMissing />],
    ["Famille", f.family ? [f.family, f.subfamily].filter(Boolean).join(" · ") : <DataMissing />],
    ["Genre commercialisé", tGender(f.gender) ?? <DataMissing />],
  ];

  return (
    <article>
      <Link href="/search" className="-mt-2 mb-4 inline-flex h-10 items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-foreground md:mb-8">
        <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden /> Retour
      </Link>

      <div className="grid gap-8 md:grid-cols-[minmax(0,11fr)_minmax(0,10fr)] md:gap-14">
        {/* Le flacon */}
        <figure className="md:sticky md:top-28 md:self-start">
          <BottleImage
            src={imageUrl}
            alt={`Flacon ${f.name}, ${f.brand}`}
            name={f.name}
            brand={f.brand}
            priority
            sizes="(min-width: 768px) 50vw, 100vw"
            className="-mx-5 aspect-[4/5] w-[calc(100%+2.5rem)] rounded-none md:mx-0 md:w-full md:rounded-[2px]"
          />
          {origin === "obf" ? (
            <figcaption className="mt-2 text-[11px] text-muted">
              Photo{" "}
              <a href="https://world.openbeautyfacts.org" className="underline decoration-border-strong underline-offset-2">
                Open Beauty Facts
              </a>
              , licence CC BY-SA
            </figcaption>
          ) : origin === "ai" ? (
            <figcaption className="mt-2 text-[11px] text-muted">Image générée par IA (Fragella), pas une photo du flacon.</figcaption>
          ) : null}
          <BottlePhotoEditor fromUrl={setBottleFromUrl.bind(null, f.id, f.slug)} fromFile={uploadBottlePhoto.bind(null, f.id, f.slug)} hasImage={Boolean(imageUrl)} />
        </figure>

        {/* L'identité */}
        <div className="min-w-0">
          <Link href={`/search?q=${encodeURIComponent(f.brand)}`} className="eyebrow text-accent hover:underline">
            {f.brand}
          </Link>
          <h1 className="mt-3 font-serif text-[2.6rem] leading-[1.02] tracking-[-0.02em] md:text-[3.6rem]">{f.name}</h1>
          {meta ? <p className="mt-4 text-[13px] uppercase tracking-[0.14em] text-muted">{meta}</p> : null}
          {f.description ? <p className="mt-6 font-serif text-xl italic leading-relaxed text-foreground/85">« {f.description} »</p> : null}

          <FragranceActions id={f.id} slug={f.slug} />

          <Section title="Accords principaux">
            {f.accords.length ? <AccordBars accords={f.accords} /> : <DataMissing label="Accords non renseignés par la source" />}
          </Section>

          <Section title="Pyramide olfactive">
            <NotePyramid {...f.notes} />
          </Section>

          {f.community ? <Community info={f.community} /> : null}

          <Section title="Tes avis">
            {myEntries?.length ? (
              <ul className="divide-y divide-border rounded-[2px] bg-surface-muted px-4">
                {myEntries.map((e) => (
                  <li key={e.id}>
                    <Link href={`/journal/${e.id}`} className="flex items-start gap-4 py-4 hover:opacity-80">
                      <span className="tabular w-12 shrink-0 font-serif text-2xl leading-none">
                        {e.overall_rating !== null ? Number(e.overall_rating).toLocaleString("fr-FR") : "—"}
                      </span>
                      <span className="min-w-0 text-sm">
                        <span className="block text-xs text-muted">{[frDate(e.tested_on), e.place].filter(Boolean).join(" · ")}</span>
                        {e.comment ? <span className="mt-1 line-clamp-2 block">{e.comment}</span> : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Pas encore d&apos;essai noté pour ce parfum.</p>
            )}
          </Section>

          <Section title="Fiche technique">
            <dl className="divide-y divide-border border-y border-border">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-right">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3">
              <SourceBadge confidence={f.confidence} sources={f.sources} />
            </div>
          </Section>
        </div>
      </div>

      <section className="mt-16 md:mt-24" aria-labelledby="similar">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 id="similar" className="font-serif text-3xl">Dans le même esprit</h2>
            <p className="mt-1 text-xs text-muted">Notes ou accords en commun, selon la source : cela ne veut pas dire qu&apos;ils sentent pareil.</p>
          </div>
        </div>
        {similar.length ? (
          <ul className="scrollbar-none -mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-4 md:px-0">
            {similar.slice(0, 8).map((s, i) => (
              <li key={`${s.provider}-${s.externalId}`} className="w-[44vw] shrink-0 snap-start md:w-auto">
                <Link
                  href={`/open?provider=${s.provider}&id=${encodeURIComponent(s.externalId)}`}
                  prefetch={false}
                  className="animate-rise group block"
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <BottleImage src={null} alt={`${s.name}, ${s.brand}`} name={s.name} brand={s.brand} className="transition-shadow group-hover:shadow-soft" />
                  <p className="eyebrow mt-3 truncate text-muted">{s.brand}</p>
                  <p className="mt-1 flex items-start justify-between gap-2 font-serif text-lg leading-snug group-hover:text-accent">
                    {s.name}
                    <ArrowUpRight className="mt-1 size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                  </p>
                  {s.reason ? <p className="mt-1 line-clamp-2 text-xs text-muted">{s.reason}</p> : null}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <DataMissing label="Aucune source ne propose de parfums proches pour l'instant" />
        )}
      </section>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-5 section-title">{title}</h2>
      {children}
    </section>
  );
}

function Dots({ value }: { value: number }) {
  return (
    <span className="flex gap-1" aria-label={`${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= value ? "h-1.5 w-5 rounded-full bg-accent" : "h-1.5 w-5 rounded-full bg-border-strong"} />
      ))}
    </span>
  );
}

function Community({ info }: { info: CommunityInfo }) {
  return (
    <Section title="Repères de la communauté">
      <div className="grid gap-5 rounded-[2px] bg-surface-muted p-5 sm:grid-cols-2">
        {info.longevity ? (
          <div>
            <p className="mb-2 text-xs text-muted">Tenue</p>
            <Dots value={info.longevity} />
          </div>
        ) : null}
        {info.projection ? (
          <div>
            <p className="mb-2 text-xs text-muted">Sillage</p>
            <Dots value={info.projection} />
          </div>
        ) : null}
        {info.seasons.length ? (
          <div>
            <p className="mb-2 text-xs text-muted">Saisons</p>
            <Chips notes={info.seasons.map(tSeason)} />
          </div>
        ) : null}
        {info.occasions.length ? (
          <div>
            <p className="mb-2 text-xs text-muted">Moments</p>
            <Chips notes={info.occasions.map(tOccasion)} />
          </div>
        ) : null}
      </div>
      <p className="mt-2 text-[11px] text-muted">Source : {info.source}. Aucune source gratuite ne publie d&apos;avis rédigés.</p>
    </Section>
  );
}
