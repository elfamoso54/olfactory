/** Statistiques de collection : fonctions pures, testées. */

export interface CollectionRow {
  id: string;
  name: string;
  brand: string;
  family: string | null;
  price: number | null;
  purchased_on: string | null;
  status: "owned" | "finished" | "sold";
}

export interface CollectionStats {
  count: number;
  totalValue: number;
  pricedCount: number;
  averagePrice: number | null;
  byBrand: { label: string; count: number }[];
  byFamily: { label: string; count: number }[];
  mostExpensive: CollectionRow[];
  latest: CollectionRow[];
}

function countBy(rows: CollectionRow[], key: (r: CollectionRow) => string) {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
  return [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "fr"));
}

/** Seuls les flacons possédés comptent dans la valeur de la collection. */
export function computeCollectionStats(all: CollectionRow[]): CollectionStats {
  const rows = all.filter((r) => r.status === "owned");
  const priced = rows.filter((r) => r.price !== null);
  const totalValue = priced.reduce((s, r) => s + (r.price ?? 0), 0);
  return {
    count: rows.length,
    totalValue,
    pricedCount: priced.length,
    averagePrice: priced.length ? totalValue / priced.length : null,
    byBrand: countBy(rows, (r) => r.brand),
    byFamily: countBy(rows, (r) => r.family ?? "Non renseignée"),
    mostExpensive: [...priced].sort((a, b) => (b.price ?? 0) - (a.price ?? 0)).slice(0, 3),
    latest: rows.filter((r) => r.purchased_on).sort((a, b) => b.purchased_on!.localeCompare(a.purchased_on!)).slice(0, 3),
  };
}

export const SORTS = {
  brand: "Marque",
  name: "A → Z",
  date: "Date d'achat",
  price: "Prix",
  family: "Famille",
} as const;
export type SortKey = keyof typeof SORTS;

export function sortRows<T extends CollectionRow>(rows: T[], sort: SortKey): T[] {
  const fr = (a: string, b: string) => a.localeCompare(b, "fr", { sensitivity: "base" });
  const byName = (a: T, b: T) => fr(a.name, b.name);
  const cmp: Record<SortKey, (a: T, b: T) => number> = {
    brand: (a, b) => fr(a.brand, b.brand) || byName(a, b),
    name: byName,
    date: (a, b) => (b.purchased_on ?? "").localeCompare(a.purchased_on ?? "") || byName(a, b),
    price: (a, b) => (b.price ?? -1) - (a.price ?? -1) || byName(a, b),
    family: (a, b) => fr(a.family ?? "~", b.family ?? "~") || byName(a, b),
  };
  return [...rows].sort(cmp[sort]);
}
