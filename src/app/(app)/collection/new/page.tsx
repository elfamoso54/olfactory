import { Suspense } from "react";
import { connection } from "next/server";
import { PageHeader } from "@/components/ui/page-header";
import { CollectionForm } from "@/features/collection/collection-form";
import { addCollectionItem } from "@/features/collection/actions";
import { getPrefill } from "@/features/shared/prefill";

export const metadata = { title: "Ajouter à la collection" };

type Params = { fragrance?: string; manual?: string; wish?: string; price?: string };

export default function NewCollectionItemPage({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <div className="max-w-2xl">
      <PageHeader eyebrow="My Collection" title="Ajouter un flacon" />
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const { fragrance, manual, wish, price } = await searchParams;
  const initial = await getPrefill({ fragrance, manual });
  const today = new Date().toISOString().slice(0, 10);
  return (
    <CollectionForm
      action={addCollectionItem}
      withPicker
      initialFragrance={initial}
      fromWishlist={wish}
      defaults={wish ? { purchased_on: today, price: price ? Number(price) : null } : {}}
      submitLabel="Ajouter à ma collection"
    />
  );
}
