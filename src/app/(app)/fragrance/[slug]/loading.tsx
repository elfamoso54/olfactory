import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" className="grid gap-8 md:grid-cols-[2fr_3fr] md:gap-12">
      <Skeleton className="aspect-[4/5]" />
      <div>
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-3 h-12 w-3/4" />
        <Skeleton className="mt-8 h-48 w-full" />
        <Skeleton className="mt-10 h-64 w-full" />
      </div>
    </div>
  );
}
