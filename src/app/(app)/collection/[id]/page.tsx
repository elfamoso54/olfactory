import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BottleImage } from "@/features/discover/bottle-image";
import { CollectionForm } from "@/features/collection/collection-form";
import { deleteCollectionItem, updateCollectionItem } from "@/features/collection/actions";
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

      <CollectionForm action={updateCollectionItem.bind(null, item.id)} defaults={item} withPicker={false} submitLabel="Enregistrer" />

      <form action={deleteCollectionItem.bind(null, item.id)} className="mt-10 border-t border-border pt-6">
        <Button type="submit" variant="ghost" size="sm" className="text-danger">
          Retirer de la collection
        </Button>
      </form>
    </>
  );
}
