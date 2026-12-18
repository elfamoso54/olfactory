import { Skeleton } from "@/components/ui/skeleton";

/** Chargement d'une page : silhouette sobre, affichée aussitôt pendant la navigation. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Chargement">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-12 w-2/3 max-w-md" />
      <Skeleton className="mt-10 h-20 w-full" />
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <Skeleton className="aspect-[4/5]" />
            <Skeleton className="mt-3 h-3 w-1/2" />
            <Skeleton className="mt-2 h-5 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}
