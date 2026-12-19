import { SearchX } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchBar } from "@/features/discover/search-bar";
import { FragranceTile } from "@/features/discover/fragrance-tile";
import { after } from "next/server";
import { importFragrance, searchCatalog } from "@/lib/catalog/service";
import { backfillImages } from "@/lib/catalog/bottle-image.server";

export const metadata = { title: "Recherche" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; error?: string }> }) {
  const { q = "", error } = await searchParams;
  const result = q.trim().length >= 2 ? await searchCatalog(q) : null;
  const total = (result?.local.length ?? 0) + (result?.remote.length ?? 0);
  if (result && total) {
    // Après la réponse : photos des premiers résultats (fiches connues, puis quelques nouvelles importées)
    after(async () => {
      const ids = result.local.slice(0, 8).map((f) => f.id);
      for (const h of result.remote.slice(0, Math.max(0, 4 - result.local.filter((f) => !f.imageUrl).length))) {
        const r = await importFragrance(h.provider, h.externalId).catch(() => null);
        if (r) ids.push(r.id);
      }
      await backfillImages(ids, 4).catch(() => null);
    });
  }

  return (
    <>
      <PageHeader title="Recherche" />
      <SearchBar defaultValue={q} autoFocus={!q} />

      {error ? (
        <p role="alert" className="mt-6 rounded-xl bg-danger/8 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
      {result?.errors.length ? (
        <p className="mt-6 text-sm text-muted">Certaines sources n&apos;ont pas répondu : {result.errors.join(" · ")}</p>
      ) : null}

      {result && total === 0 ? (
        <EmptyState icon={SearchX} title="Aucun résultat" description={`Aucune source ne connaît « ${q} ». Vérifie l'orthographe ou essaie le nom de la marque.`} />
      ) : null}

      {result && total > 0 ? (
        <>
          <p className="mt-8 text-sm text-muted">
            {total} résultat{total > 1 ? "s" : ""}
          </p>
          <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
            {result.local.map((f, i) => (
              <li key={`l-${f.slug}`}>
                <FragranceTile href={`/fragrance/${f.slug}`} name={f.name} brand={f.brand} meta={[f.family, f.year].filter(Boolean).join(" · ") || null} imageUrl={f.imageUrl} index={i} />
              </li>
            ))}
            {result.remote.map((h, i) => (
              <li key={`r-${h.provider}-${h.externalId}`}>
                <FragranceTile
                  href={`/open?provider=${h.provider}&id=${encodeURIComponent(h.externalId)}&q=${encodeURIComponent(q)}`}
                  prefetch={false}
                  name={h.name}
                  brand={h.brand}
                  meta={[h.family, h.year].filter(Boolean).join(" · ") || null}
                  imageUrl={h.imageUrl}
                  index={result.local.length + i}
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
