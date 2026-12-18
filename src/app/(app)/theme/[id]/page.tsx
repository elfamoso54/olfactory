import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { FragranceTile, TileGrid } from "@/features/discover/fragrance-tile";
import { TONES } from "@/features/discover/editorial";
import { findTheme, pickHref, themePicks, warmPicks } from "@/lib/catalog/editorial.server";
import { cn } from "@/lib/utils";

export default function ThemePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <ThemeView params={params} />
    </Suspense>
  );
}

async function ThemeView({ params }: { params: Promise<{ id: string }> }) {
  const theme = findTheme((await params).id);
  if (!theme) notFound();
  const picks = await themePicks(theme, 20);
  after(() => warmPicks(picks, 4).catch(() => null)); // quelques photos de plus à chaque visite
  return (
    <>
      <Link href="/" className="-mt-2 mb-4 inline-flex h-10 items-center gap-1.5 text-[13px] text-muted hover:text-foreground">
        <ArrowLeft className="size-4" strokeWidth={1.5} /> Découvrir
      </Link>
      <header className={cn("-mx-5 mb-12 px-5 py-14 md:mx-0 md:rounded-[2px] md:px-12 md:py-20", TONES[theme.tone])}>
        <p className="eyebrow opacity-70">{theme.kicker}</p>
        <h1 className="mt-4 font-serif text-[2.6rem] leading-[1] md:text-[4rem]">{theme.title}</h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed opacity-85">{theme.blurb}</p>
      </header>
      {picks.length ? (
        <TileGrid>
          {picks.map((p, i) => (
            <li key={p.externalId}>
              <FragranceTile href={pickHref(p)} prefetch={false} name={p.name} brand={p.brand} imageUrl={p.imageUrl} meta={[p.family, p.year].filter(Boolean).join(" · ") || null} index={i} />
            </li>
          ))}
        </TileGrid>
      ) : (
        <p className="text-sm text-muted">La source ne répond pas pour l&apos;instant. Réessaie dans un moment.</p>
      )}
      <p className="mt-14 text-[11px] text-muted">
        <a href="https://10ml.com/perfume-api" className="underline underline-offset-2" target="_blank" rel="noreferrer">
          Data: 10ML Fragrance Index
        </a>
      </p>
    </>
  );
}
