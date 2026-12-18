import { Suspense } from "react";
import { after, connection } from "next/server";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchBar } from "@/features/discover/search-bar";
import { FragranceTile, TileGrid } from "@/features/discover/fragrance-tile";
import { Hero, HouseCard, Rail, ScrollRow, ThemeCard } from "@/features/discover/editorial";
import { getRecentlyViewed } from "@/features/discover/queries";
import { loadTaste } from "@/features/profile/queries";
import { backfillImages } from "@/lib/catalog/bottle-image.server";
import { THEMES, nicheHouses, rotateDaily, seasonTheme, themePicks, warmPicks } from "@/lib/catalog/editorial.server";

export default function DiscoverPage() {
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <SeasonHero />
      </Suspense>

      <Suspense fallback={null}>
        <ForYou />
      </Suspense>

      <Rail title="Collections" kicker="Explorer par univers">
        <ScrollRow className="md:grid-cols-3">
          {THEMES.map((t, i) => (
            <li key={t.id} className="w-[68vw] shrink-0 snap-start sm:w-[42vw] md:w-auto">
              <ThemeCard theme={t} index={i} />
            </li>
          ))}
        </ScrollRow>
      </Rail>

      <Suspense fallback={null}>
        <Houses />
      </Suspense>

      <Suspense fallback={null}>
        <Recent />
      </Suspense>

      <p className="mt-20 text-center text-[11px] text-muted">
        Sélections :{" "}
        <a href="https://10ml.com/perfume-api" className="underline underline-offset-2" target="_blank" rel="noreferrer">
          Data: 10ML Fragrance Index
        </a>
      </p>
    </>
  );
}

function HeroSkeleton() {
  return (
    <div className="grid gap-8 md:grid-cols-[5fr_6fr]" aria-busy="true">
      <div className="space-y-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-14 w-full rounded-full" />
      </div>
      <Skeleton className="aspect-[4/3] w-full" />
    </div>
  );
}

async function SeasonHero() {
  await connection(); // la saison dépend du jour : rendu à la demande
  const theme = seasonTheme();
  const picks = await themePicks(theme, 12);
  const shown = rotateDaily(picks).slice(0, 3);
  after(() => warmPicks(shown).catch(() => null)); // photos prêtes à la prochaine visite
  return <Hero theme={theme} picks={shown} search={<SearchBar />} />;
}

async function ForYou() {
  const { recs } = await loadTaste();
  if (!recs.length) return null;
  after(() => backfillImages(recs.slice(0, 8).map((r) => r.id), 4).catch(() => null));
  return (
    <Rail title="Pour toi" kicker="D'après tes goûts">
      <ScrollRow>
        {recs.slice(0, 8).map((r, i) => (
          <li key={r.id} className="w-[44vw] shrink-0 snap-start md:w-auto">
            <FragranceTile href={`/fragrance/${r.card.slug}`} name={r.card.name} brand={r.card.brand} meta={r.because.length ? `Pour : ${r.because.join(", ")}` : null} imageUrl={r.card.imageUrl} index={i} />
          </li>
        ))}
      </ScrollRow>
    </Rail>
  );
}

async function Houses() {
  const houses = await nicheHouses(8);
  if (!houses.length) return null;
  return (
    <Rail title="Maisons à découvrir" kicker="Parfumerie de niche">
      <ScrollRow>
        {houses.map((h, i) => (
          <li key={h.id} className="w-[60vw] shrink-0 snap-start sm:w-[36vw] md:w-auto">
            <HouseCard house={h} index={i} />
          </li>
        ))}
      </ScrollRow>
    </Rail>
  );
}

async function Recent() {
  const recent = await getRecentlyViewed(8);
  if (!recent.length) return null;
  after(() => backfillImages(recent.map((f) => f.id), 4).catch(() => null));
  return (
    <Rail title="Vus récemment" kicker="Ton catalogue">
      <TileGrid>
        {recent.map((f, i) => (
          <li key={f.slug}>
            <FragranceTile href={`/fragrance/${f.slug}`} name={f.name} brand={f.brand} meta={[f.family, f.year].filter(Boolean).join(" · ") || null} imageUrl={f.imageUrl} index={i} />
          </li>
        ))}
      </TileGrid>
    </Rail>
  );
}
