import { Suspense } from "react";
import { Compass } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchBar } from "@/features/discover/search-bar";
import { FragranceTile } from "@/features/discover/fragrance-tile";
import { getRecentlyViewed } from "@/features/discover/queries";
import { loadTaste } from "@/features/profile/queries";

export default function DiscoverPage() {
  return (
    <>
      <p className="mb-10 text-[11px] font-semibold tracking-[0.32em] md:hidden">OLFACTORY</p>
      <PageHeader title="Découvrir" />
      <SearchBar />

      <Suspense fallback={null}>
        <ForYou />
      </Suspense>

      <section className="mt-14" aria-labelledby="recent-title">
        <h2 id="recent-title" className="mb-5 section-title">
          Vus récemment
        </h2>
        <Suspense fallback={<GridSkeleton />}>
          <RecentGrid />
        </Suspense>
      </section>
    </>
  );
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="aspect-[4/5]" />
      ))}
    </div>
  );
}

async function RecentGrid() {
  const recent = await getRecentlyViewed();
  return recent.length ? (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {recent.map((f) => (
              <li key={f.slug}>
                <FragranceTile
                  href={`/fragrance/${f.slug}`}
                  name={f.name}
                  brand={f.brand}
                  meta={[f.family, f.year].filter(Boolean).join(" · ") || null}
                  imageUrl={f.imageUrl}
                />
              </li>
            ))}
          </ul>
  ) : (
    <EmptyState
      icon={Compass}
      title="Ton catalogue est vide"
      description="Cherche un parfum ci-dessus : chaque fiche consultée est gardée ici, même si la source ne répond plus."
    />
  );
}

async function ForYou() {
  const { recs } = await loadTaste();
  if (!recs.length) return null;
  return (
    <section className="mt-14" aria-labelledby="foryou-title">
      <h2 id="foryou-title" className="mb-5 section-title">
        Pour toi
      </h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
        {recs.slice(0, 4).map((r) => (
          <li key={r.id}>
            <FragranceTile
              href={`/fragrance/${r.card.slug}`}
              name={r.card.name}
              brand={r.card.brand}
              meta={r.because.length ? `Pour : ${r.because.join(", ")}` : null}
              imageUrl={r.card.imageUrl}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
