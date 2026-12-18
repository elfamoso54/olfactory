import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Footprints, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listWalks } from "@/features/walks/queries";
import { frDate } from "@/lib/form";

export const metadata = { title: "Balades olfactives" };

export default function WalksPage() {
  return (
    <>
      <Link href="/journal" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Journal
      </Link>
      <PageHeader
        eyebrow="Olfactive Walk"
        title="Balades olfactives"
        action={
          <Button asChild size="sm">
            <Link href="/journal/walks/new">
              <Plus /> Démarrer
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <Walks />
      </Suspense>
    </>
  );
}

async function Walks() {
  const walks = await listWalks();
  if (!walks.length) {
    return (
      <EmptyState
        icon={Footprints}
        title="Aucune balade"
        description="Une journée en parfumerie ? Démarre une session : tu ajoutes chaque parfum testé sans quitter l'écran, et un récapitulatif est créé à la fin."
        action={
          <Button asChild>
            <Link href="/journal/walks/new">Démarrer une balade</Link>
          </Button>
        }
      />
    );
  }
  return (
    <ul className="divide-y divide-border border-y border-border">
      {walks.map((w) => (
        <li key={w.id}>
          <Link href={`/journal/walks/${w.id}`} className="flex items-center justify-between gap-4 py-4 hover:bg-surface-muted/50">
            <span className="min-w-0">
              <span className="block truncate font-serif text-xl font-semibold">{w.name}</span>
              <span className="block text-xs text-muted">
                {[frDate(w.walked_on), w.city, `${w.entry_count} parfum${w.entry_count > 1 ? "s" : ""}`].filter(Boolean).join(" · ")}
              </span>
            </span>
            {w.ended_at ? null : <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs text-accent-foreground">En cours</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
