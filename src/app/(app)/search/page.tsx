import { SearchX } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchBar } from "@/features/discover/search-bar";
import { FragranceTile } from "@/features/discover/fragrance-tile";
import { searchCatalog } from "@/lib/catalog/service";

export const metadata = { title: "Recherche" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; error?: string }> }) {
  const { q = "", error } = await searchParams;
  const result = q.trim().length >= 2 ? await searchCatalog(q) : null;
  const total = (result?.local.length ?? 0) + (result?.remote.length ?? 0);

  return (
    <>
      <PageHeader eyebrow="Discover" title="Recherche" />
      <SearchBar defaultValue={q} autoFocus={!q} />

      {error ? (
        <p role="alert" className="mt-6 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-danger">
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
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {result.local.map((f) => (
              <li key={`l-${f.slug}`}>
                <FragranceTile href={`/fragrance/${f.slug}`} name={f.name} brand={f.brand} meta={[f.family, f.year].filter(Boolean).join(" · ") || null} imageUrl={f.imageUrl} />
              </li>
            ))}
            {result.remote.map((h) => (
              <li key={`r-${h.provider}-${h.externalId}`}>
                <FragranceTile
                  href={`/open?provider=${h.provider}&id=${encodeURIComponent(h.externalId)}&q=${encodeURIComponent(q)}`}
                  prefetch={false}
                  name={h.name}
                  brand={h.brand}
                  meta={[h.family, h.year].filter(Boolean).join(" · ") || null}
                  imageUrl={h.imageUrl}
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
