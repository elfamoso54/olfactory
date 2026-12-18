import { describe, expect, it } from "vitest";
import { computeDna, recommend, signalWeight, type Composition } from "./dna";

const comp = (id: string, notes: string[], accords: string[] = []): Composition => ({
  id,
  notes: notes.map((name) => ({ name, layer: "heart" })),
  accords: accords.map((name) => ({ name, strength: 1 })),
});

const catalog = [
  comp("a", ["Vétiver", "Bergamote"], ["Boisé"]),
  comp("b", ["Vétiver", "Cèdre"], ["Boisé"]),
  comp("c", ["Vanille", "Tonka"], ["Gourmand"]),
  comp("d", ["Oud", "Rose"], ["Oriental"]),
];

describe("signalWeight", () => {
  it("rend une mauvaise note négative", () => {
    expect(signalWeight({ fragranceId: "x", kind: "tested", rating: 2 })).toBeLessThan(0);
    expect(signalWeight({ fragranceId: "x", kind: "tested", rating: 9 })).toBeGreaterThan(0);
  });
});

describe("computeDna", () => {
  it("met en avant les notes des parfums possédés et sort les rejets", () => {
    const dna = computeDna(
      [
        { fragranceId: "a", kind: "owned" },
        { fragranceId: "c", kind: "tested", rating: 1 },
      ],
      catalog,
    );
    expect(dna.basis).toBe(2);
    expect(dna.notes[0].label).toBe("Bergamote");
    expect(dna.notes.map((n) => n.label)).not.toContain("Vanille");
    expect(dna.disliked).toContain("Vanille");
    expect(dna.accords[0]).toEqual({ label: "Boisé", score: 1 });
  });

  it("reste vide sans données", () => {
    expect(computeDna([], catalog)).toEqual({ basis: 0, notes: [], accords: [], disliked: [] });
  });
});

describe("recommend", () => {
  it("propose le parfum le plus proche, jamais un parfum déjà lié", () => {
    const recs = recommend([{ fragranceId: "a", kind: "owned" }], catalog, catalog);
    expect(recs.map((r) => r.id)).toEqual(["b"]);
    expect(recs[0].because).toContain("Vétiver");
  });

  it("ne recommande rien sans goût connu", () => {
    expect(recommend([], catalog, catalog)).toEqual([]);
  });
});

import { yearRecap } from "./dna";

describe("yearRecap", () => {
  it("compte l'année demandée seulement", () => {
    const r = yearRecap(
      [
        { fragranceId: "a", rating: 8, testedOn: "2026-03-01", season: "spring", walkId: "w" },
        { fragranceId: "b", rating: 6, testedOn: "2026-07-01", season: "summer", walkId: "w" },
        { fragranceId: "c", rating: 10, testedOn: "2025-07-01", season: "summer", walkId: null },
      ],
      ["2026-01-02", "2024-05-05"],
      2026,
    );
    expect(r).toMatchObject({ tests: 2, walks: 1, bottles: 1, average: 7 });
    expect(r.best.map((b) => b.fragranceId)).toEqual(["a", "b"]);
  });
});

import { monthlyRatings } from "./dna";

describe("monthlyRatings", () => {
  it("fait la moyenne par mois en ignorant les essais non notés", () => {
    expect(
      monthlyRatings([
        { rating: 8, testedOn: "2026-03-01" },
        { rating: 6, testedOn: "2026-03-20" },
        { rating: null, testedOn: "2026-04-02" },
        { rating: 9, testedOn: "2026-01-05" },
      ]),
    ).toEqual([
      { month: "2026-01", average: 9, count: 1 },
      { month: "2026-03", average: 7, count: 2 },
    ]);
  });
});
