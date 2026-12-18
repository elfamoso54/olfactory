import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { WishForm } from "@/features/wishlist/wish-form";
import { addWish } from "@/features/wishlist/actions";
import { getPrefill } from "@/features/shared/prefill";

export const metadata = { title: "Nouvelle envie" };

export default function NewWishPage({ searchParams }: { searchParams: Promise<{ fragrance?: string }> }) {
  return (
    <div className="max-w-2xl">
      <PageHeader eyebrow="Wishlist" title="Nouvelle envie" />
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: { searchParams: Promise<{ fragrance?: string }> }) {
  const { fragrance } = await searchParams;
  return <WishForm action={addWish} withPicker initialFragrance={await getPrefill({ fragrance })} submitLabel="Ajouter à ma wishlist" />;
}
