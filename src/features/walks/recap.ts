/** Récapitulatif d'une balade olfactive : fonction pure, testée. */
export interface WalkEntry {
  id: string;
  name: string;
  brand: string;
  overall_rating: number | null;
  to_revisit: boolean;
}

export function walkRecap(entries: WalkEntry[]) {
  const rated = entries.filter((e) => e.overall_rating !== null);
  const sorted = [...rated].sort((a, b) => b.overall_rating! - a.overall_rating!);
  return {
    count: entries.length,
    ratedCount: rated.length,
    average: rated.length ? rated.reduce((s, e) => s + e.overall_rating!, 0) / rated.length : null,
    top3: sorted.slice(0, 3),
    /** Meilleures découvertes : 8/10 et plus. */
    best: sorted.filter((e) => e.overall_rating! >= 8),
    toRevisit: entries.filter((e) => e.to_revisit),
  };
}
