import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BottleImage } from "@/features/discover/bottle-image";
import { CollectionForm } from "@/features/collection/collection-form";
import { deleteCollectionItem, linkToCatalog, updateCollectionItem } from "@/features/collection/actions";
import { findCatalogMatches } from "@/features/collection/catalog-match.server";
import { getCollectionItem } from "@/features/collection/queries";

export const metadata = { title: "Flacon" };

export default function CollectionItemPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="max-w-3xl">
      <Link href="/collection" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Collection
      </Link>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Item params={params} />
      </Suspense>
    </div>
  );
}

async function Item({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await getCollectionItem(id);
  if (!item) notFound();
  const f = item.fragrance;

  return (
    <>
      <div className="mb-8 grid grid-cols-[6rem_1fr] items-center gap-5 sm:grid-cols-[8rem_1fr]">
        <BottleImage src={f.imageUrl} alt={f.name} sizes="128px" />
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">{f.brand}</p>
          <h1 className="font-serif text-3xl font-normal leading-tight sm:text-3xl">{f.name}</h1>
          {f.slug ? (
            <Link href={`/fragrance/${f.slug}`} className="mt-1 inline-block text-sm text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
              Voir la fiche du parfum
            </Link>
          ) : (
            <p className="mt-1 text-xs text-muted">Parfum saisi à la main</p>
          )}
        </div>
      </div>

      {!f.slug && (
        <Suspense fallback={null}>
          <Matches itemId={item.id} brand={f.brand} name={f.name} />
        </Suspense>
      )}

      <CollectionForm action={updateCollectionItem.bind(null, item.id)} defaults={item} withPicker={false} submitLabel="Enregistrer" />

      <form action={deleteCollectionItem.bind(null, item.id)} className="mt-10 border-t border-border pt-6">
        <Button type="submit" variant="ghost" size="sm" className="text-danger">
          Retirer de la collection
        </Button>
      </form>
    </>
  );
}

/** Parfum saisi à la main : propose la fiche du catalogue correspondante (photo, notes, accords). */
async function Matches({ itemId, brand, name }: { itemId: string; brand: string; name: string }) {
  const matches = await findCatalogMatches(brand, name);
  if (!matches.length) return null;
  return (
    <section className="mb-10 rounded-[2px] bg-surface-muted p-5">
      <p className="eyebrow text-accent">Fiche trouvée</p>
      <p className="mt-2 text-sm text-muted">Relie ce flacon à sa fiche pour avoir la photo, les notes et les accords. Tes infos (format, prix…) sont gardées.</p>
      <ul className="mt-4 space-y-3">
        {matches.map((m) => (
          <li key={m.key}>
            <form action={linkToCatalog.bind(null, itemId, m.key)} className="flex items-center gap-4 border border-border bg-surface p-3">
              <div className="w-14 shrink-0">
                <BottleImage src={m.imageUrl} alt={m.name} sizes="56px" label="none" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{m.brand}</p>
                <p className="font-serif text-lg leading-tight">{m.name}</p>
                {(m.variant || m.year) && <p className="text-xs text-muted">{[m.variant, m.year].filter(Boolean).join(" · ")}</p>}
              </div>
              <Button type="submit" size="sm">Relier</Button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
