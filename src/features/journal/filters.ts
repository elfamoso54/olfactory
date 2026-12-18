import type { Criterion, Medium, Season } from "./constants";

export interface JournalRow {
  id: string;
  tested_on: string;
  overall_rating: number | null;
  season: Season | null;
  occasion: string | null;
  medium: Medium | null;
  brand: string;
  family: string | null;
  owned: boolean;
  ratings: Partial<Record<Criterion, number>>;
}

export interface JournalFilters {
  minRating?: number;
  brand?: string;
  family?: string;
  season?: Season;
  occasion?: string;
  medium?: Medium;
  minLongevity?: number;
  minSillage?: number;
  owned?: "yes" | "no";
  from?: string;
  to?: string;
}

/** Lit les filtres depuis l'URL en ignorant toute valeur invalide. */
export function parseFilters(p: Record<string, string | undefined>): JournalFilters {
  const n = (v?: string) => {
    const x = v ? Number(v) : NaN;
    return Number.isFinite(x) && x >= 0 && x <= 10 ? x : undefined;
  };
  const d = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
  return {
    minRating: n(p.min),
    brand: p.brand || undefined,
    family: p.family || undefined,
    season: p.season && ["spring", "summer", "autumn", "winter"].includes(p.season) ? (p.season as Season) : undefined,
    occasion: p.occasion || undefined,
    medium: p.medium === "skin" || p.medium === "strip" ? p.medium : undefined,
    minLongevity: n(p.longevity),
    minSillage: n(p.sillage),
    owned: p.owned === "yes" || p.owned === "no" ? p.owned : undefined,
    from: d(p.from),
    to: d(p.to),
  };
}

/** Une entrée sans valeur pour un critère filtré est exclue : on ne suppose rien. */
export function applyFilters<T extends JournalRow>(rows: T[], f: JournalFilters): T[] {
  return rows.filter(
    (r) =>
      (f.minRating === undefined || (r.overall_rating ?? -1) >= f.minRating) &&
      (!f.brand || r.brand === f.brand) &&
      (!f.family || r.family === f.family) &&
      (!f.season || r.season === f.season) &&
      (!f.occasion || r.occasion === f.occasion) &&
      (!f.medium || r.medium === f.medium) &&
      (f.minLongevity === undefined || (r.ratings.longevity ?? -1) >= f.minLongevity) &&
      (f.minSillage === undefined || (r.ratings.sillage ?? -1) >= f.minSillage) &&
      (!f.owned || r.owned === (f.owned === "yes")) &&
      (!f.from || r.tested_on >= f.from) &&
      (!f.to || r.tested_on <= f.to),
  );
}

export const activeFilterCount = (f: JournalFilters) => Object.values(f).filter((v) => v !== undefined).length;
