/** Profil olfactif et recommandations : fonctions pures, testées. Aucune donnée inventée : tout vient des notes et accords publiés par les sources. */

export interface Composition {
  id: string;
  notes: { name: string; layer: "top" | "heart" | "base" | "flat" }[];
  accords: { name: string; strength: number | null }[];
}

/** Signal personnel sur un parfum du catalogue. */
export interface Signal {
  fragranceId: string;
  kind: "owned" | "past" | "wish" | "tested";
  rating?: number | null; // 0 à 10, pour un essai
}

export interface Weighted {
  label: string;
  score: number; // part, de 0 à 1
}

export interface Dna {
  basis: number; // nombre de parfums qui ont servi au calcul
  notes: Weighted[];
  accords: Weighted[];
  disliked: string[];
}

const LAYER_WEIGHT = { top: 0.6, heart: 1, base: 1, flat: 0.9 } as const;

/** Poids d'un signal : positif = goût, négatif = rejet. */
export function signalWeight(s: Signal): number {
  switch (s.kind) {
    case "owned":
      return 1;
    case "past":
      return 0.6;
    case "wish":
      return 0.5;
    case "tested":
      return s.rating == null ? 0.2 : (s.rating - 5) / 5;
  }
}

function aggregate(signals: Signal[]) {
  const w = new Map<string, number>();
  for (const s of signals) w.set(s.fragranceId, (w.get(s.fragranceId) ?? 0) + signalWeight(s));
  return w;
}

function top(map: Map<string, number>, n: number): Weighted[] {
  const pos = [...map.entries()].filter(([, v]) => v > 0);
  const total = pos.reduce((s, [, v]) => s + v, 0);
  return pos
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr"))
    .slice(0, n)
    .map(([label, v]) => ({ label, score: v / total }));
}

/** Vecteurs bruts (note → poids, accord → poids) tirés des signaux. */
export function tasteVectors(signals: Signal[], compositions: Composition[]) {
  const weights = aggregate(signals);
  const notes = new Map<string, number>();
  const accords = new Map<string, number>();
  for (const c of compositions) {
    const w = weights.get(c.id);
    if (!w) continue;
    const seen = new Map<string, number>();
    for (const n of c.notes) seen.set(n.name, Math.max(seen.get(n.name) ?? 0, LAYER_WEIGHT[n.layer]));
    for (const [name, lw] of seen) notes.set(name, (notes.get(name) ?? 0) + w * lw);
    for (const a of c.accords) accords.set(a.name, (accords.get(a.name) ?? 0) + w * (a.strength ?? 0.5));
  }
  return { notes, accords, weights };
}

export function computeDna(signals: Signal[], compositions: Composition[]): Dna {
  const { notes, accords, weights } = tasteVectors(signals, compositions);
  const known = new Set(compositions.filter((c) => c.notes.length || c.accords.length).map((c) => c.id));
  return {
    basis: [...weights.keys()].filter((id) => known.has(id)).length,
    notes: top(notes, 10),
    accords: top(accords, 8),
    disliked: [...notes.entries()]
      .filter(([, v]) => v < 0)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 6)
      .map(([k]) => k),
  };
}

export interface Recommendation {
  id: string;
  score: number;
  because: string[]; // notes ou accords communs
}

/** Classe les parfums du catalogue non encore liés à l'utilisateur, par proximité avec ses goûts. */
export function recommend(signals: Signal[], compositions: Composition[], candidates: Composition[], limit = 8): Recommendation[] {
  const { notes, accords, weights } = tasteVectors(signals, compositions);
  if (![...notes.values(), ...accords.values()].some((v) => v > 0)) return [];
  const out: Recommendation[] = [];
  for (const c of candidates) {
    if (weights.has(c.id)) continue;
    const features = new Set(c.notes.map((n) => n.name));
    let score = 0;
    const hits: [string, number][] = [];
    for (const name of features) {
      const v = notes.get(name) ?? 0;
      score += v;
      if (v > 0) hits.push([name, v]);
    }
    for (const a of c.accords) {
      const v = (accords.get(a.name) ?? 0) * (a.strength ?? 0.5);
      score += v;
      if (v > 0) hits.push([a.name, v]);
    }
    const size = features.size + c.accords.length;
    if (!size || score <= 0) continue;
    out.push({
      id: c.id,
      score: score / Math.sqrt(size),
      because: [...new Set(hits.sort((x, y) => y[1] - x[1]).map(([k]) => k))].slice(0, 3),
    });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

export interface RatedTest {
  fragranceId: string | null;
  rating: number | null;
  testedOn: string; // AAAA-MM-JJ
  season: string | null;
  walkId: string | null;
}

/** Récap d'une année : uniquement des comptes, rien d'extrapolé. */
export function yearRecap(tests: RatedTest[], bottleDates: string[], year: number) {
  const y = String(year);
  const inYear = tests.filter((t) => t.testedOn.startsWith(y));
  const rated = inYear.filter((t) => t.rating !== null);
  const seasons = new Map<string, number>();
  for (const t of inYear) if (t.season) seasons.set(t.season, (seasons.get(t.season) ?? 0) + 1);
  return {
    tests: inYear.length,
    walks: new Set(inYear.map((t) => t.walkId).filter(Boolean)).size,
    bottles: bottleDates.filter((d) => d.startsWith(y)).length,
    average: rated.length ? rated.reduce((s, t) => s + t.rating!, 0) / rated.length : null,
    best: [...rated].filter((t) => t.fragranceId).sort((a, b) => b.rating! - a.rating! || b.testedOn.localeCompare(a.testedOn)).slice(0, 3),
    season: [...seasons.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  };
}

/** Note moyenne par mois (essais notés seulement), du plus ancien au plus récent, sur les 12 derniers mois actifs. */
export function monthlyRatings(tests: { rating: number | null; testedOn: string }[], months = 12) {
  const m = new Map<string, { sum: number; n: number }>();
  for (const t of tests) {
    if (t.rating === null) continue;
    const k = t.testedOn.slice(0, 7);
    const cur = m.get(k) ?? { sum: 0, n: 0 };
    m.set(k, { sum: cur.sum + t.rating, n: cur.n + 1 });
  }
  return [...m.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-months)
    .map(([month, { sum, n }]) => ({ month, average: sum / n, count: n }));
}
