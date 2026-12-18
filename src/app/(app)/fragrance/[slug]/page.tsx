import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DataMissing } from "@/components/ui/data-missing";
import { BottleImage } from "@/features/discover/bottle-image";
import { NotePyramid } from "@/features/discover/note-pyramid";
import { AccordBars } from "@/features/discover/accord-bars";
import { SourceBadge } from "@/features/discover/source-badge";
import { getFragranceBySlug } from "@/features/discover/queries";
import { getSimilarFromProviders } from "@/lib/catalog/service";
import { FragranceActions } from "@/features/discover/fragrance-actions";
import { ensureBottleImage, isFragellaImage } from "@/lib/catalog/bottle-image.server";
import { uploadBottlePhoto } from "@/features/discover/bottle-photo-actions";
import { BottlePhotoButton } from "@/features/discover/bottle-photo-button";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const f = await getFragranceBySlug((await params).slug);
  return { title: f ? `${f.name} — ${f.brand}` : "Parfum" };
}

export default async function FragrancePage({ params }: { params: Promise<{ slug: string }> }) {
  const f = await getFragranceBySlug((await params).slug);
  if (!f) notFound();
  const [similar, foundImage] = await Promise.all([
    getSimilarFromProviders(f.sources),
    f.imageUrl ? Promise.resolve(f.imageUrl) : ensureBottleImage({ id: f.id, brand: f.brand, name: f.name, concentration: f.concentration }),
  ]);
  const imageUrl = f.imageUrl ?? foundImage;

  const facts: [string, React.ReactNode][] = [
    ["Année", f.year ?? <DataMissing />],
    ["Concentration", f.concentration ?? <DataMissing />],
    ["Parfumeur", f.perfumers.length ? f.perfumers.join(", ") : <DataMissing />],
    ["Famille", f.family ? [f.family, f.subfamily].filter(Boolean).join(" · ") : <DataMissing />],
    ["Genre commercialisé", f.gender ?? <DataMissing />],
  ];

  return (
    <article>
      <Link href="/search" className="mb-6 inline-flex h-11 items-center gap-1.5 text-[13px] text-muted hover:text-foreground">
        <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden /> Retour
      </Link>

      <div className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-12">
        <figure className="md:sticky md:top-12 md:self-start">
          <BottleImage src={imageUrl} alt={`Flacon ${f.name}`} sizes="(min-width: 768px) 40vw, 100vw" className="-mx-6 aspect-[4/3] w-[calc(100%+3rem)] md:sticky md:aspect-[4/5] md:top-12 md:mx-0 md:w-full" />
          {imageUrl?.startsWith("https://images.openbeautyfacts.org/") ? (
            <figcaption className="mt-2 text-[11px] text-muted">
              Photo{" "}
              <a href="https://world.openbeautyfacts.org" className="underline decoration-border underline-offset-2">
                Open Beauty Facts
              </a>
              , licence CC BY-SA
            </figcaption>
          ) : isFragellaImage(imageUrl) ? (
            <figcaption className="mt-2 text-[11px] text-muted">Image générée par IA (Fragella), pas une photo.</figcaption>
          ) : null}
          <BottlePhotoButton action={uploadBottlePhoto.bind(null, f.id, f.slug)} label={imageUrl ? "Remplacer par ma photo" : "Ajouter ma photo du flacon"} />
        </figure>

        <div>
          <p className="section-title">{f.brand}</p>
          <h1 className="mt-3 font-serif text-[2.25rem] leading-[1.1] tracking-[-0.01em] md:text-5xl">{f.name}</h1>
          <div className="mt-3">
            <SourceBadge confidence={f.confidence} sources={f.sources} />
          </div>
          <FragranceActions id={f.id} slug={f.slug} />

          <dl className="mt-8 divide-y divide-border border-b border-t border-b-border border-t-foreground">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3 text-sm">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>

          <section className="mt-12" aria-labelledby="pyramid">
            <h2 id="pyramid" className="mb-4 section-title">Pyramide olfactive</h2>
            <NotePyramid {...f.notes} />
          </section>

          <section className="mt-12" aria-labelledby="accords">
            <h2 id="accords" className="mb-4 section-title">Accords principaux</h2>
            {f.accords.length ? <AccordBars accords={f.accords} /> : <DataMissing label="Accords non renseignés par la source" />}
          </section>

          <section className="mt-12" aria-labelledby="description">
            <h2 id="description" className="mb-4 section-title">Description</h2>
            {f.description ? <p className="leading-relaxed">{f.description}</p> : <DataMissing />}
          </section>

          <section className="mt-12" aria-labelledby="similar">
            <h2 id="similar" className="mb-1 section-title">Parfums proches</h2>
            <p className="mb-4 text-xs text-muted">Notes ou accords en commun : cela ne veut pas dire qu&apos;ils sentent pareil.</p>
            {similar.length ? (
              <ul className="divide-y divide-border border-y border-border">
                {similar.map((s) => (
                  <li key={`${s.provider}-${s.externalId}`}>
                    <Link href={`/open?provider=${s.provider}&id=${encodeURIComponent(s.externalId)}`} prefetch={false} className="block py-4 hover:opacity-70">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{s.brand}</span>
                      <span className="mt-1 block font-serif text-lg">{s.name}</span>
                      {s.reason ? <span className="block text-xs text-muted">{s.reason}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <DataMissing label="Aucune source ne propose de parfums proches pour l'instant" />
            )}
          </section>
        </div>
      </div>
    </article>
  );
}
