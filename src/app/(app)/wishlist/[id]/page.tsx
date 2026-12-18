import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WishForm } from "@/features/wishlist/wish-form";
import { deleteWish, updateWish } from "@/features/wishlist/actions";
import { getWish } from "@/features/wishlist/queries";

export const metadata = { title: "Envie" };

export default function WishPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="max-w-2xl">
      <Link href="/wishlist" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Wishlist
      </Link>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Wish params={params} />
      </Suspense>
    </div>
  );
}

async function Wish({ params }: { params: Promise<{ id: string }> }) {
  const w = await getWish((await params).id);
  if (!w) notFound();
  return (
    <>
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">{w.fragrance.brand}</p>
      <h1 className="mb-8 font-serif text-4xl font-semibold">{w.fragrance.name}</h1>
      <WishForm action={updateWish.bind(null, w.id)} withPicker={false} defaults={w} submitLabel="Enregistrer" />
      <form action={deleteWish.bind(null, w.id)} className="mt-10 border-t border-border pt-6">
        <Button type="submit" variant="ghost" size="sm" className="text-danger">
          Retirer de la wishlist
        </Button>
      </form>
    </>
  );
}
