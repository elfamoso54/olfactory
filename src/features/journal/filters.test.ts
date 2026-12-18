import { describe, expect, it } from "vitest";
import { activeFilterCount, applyFilters, parseFilters, type JournalRow } from "./filters";

const r = (over: Partial<JournalRow>): JournalRow => ({
  id: "x",
  tested_on: "2026-12-01",
  overall_rating: null,
  season: null,
  occasion: null,
  medium: null,
  brand: "B",
  family: null,
  owned: false,
  ratings: {},
  ...over,
});

describe("parseFilters", () => {
  it("ignore les valeurs invalides", () => {
    const f = parseFilters({ min: "12", season: "été", medium: "skin", from: "hier", owned: "yes" });
    expect(f).toMatchObject({ minRating: undefined, season: undefined, medium: "skin", from: undefined, owned: "yes" });
    expect(activeFilterCount(f)).toBe(2);
  });
});

describe("applyFilters", () => {
  const rows = [
    r({ id: "a", overall_rating: 9, ratings: { longevity: 8 }, season: "winter", owned: true, tested_on: "2026-12-10" }),
    r({ id: "b", overall_rating: 6, ratings: {}, season: "summer" }),
    r({ id: "c", overall_rating: null, brand: "Dior" }),
  ];
  const ids = (f: Parameters<typeof applyFilters>[1]) => applyFilters(rows, f).map((x) => x.id);

  it("note minimale : une entrée non notée est exclue", () => expect(ids({ minRating: 5 })).toEqual(["a", "b"]));
  it("tenue minimale : critère non renseigné exclu", () => expect(ids({ minLongevity: 1 })).toEqual(["a"]));
  it("saison, marque, possédé", () => {
    expect(ids({ season: "summer" })).toEqual(["b"]);
    expect(ids({ brand: "Dior" })).toEqual(["c"]);
    expect(ids({ owned: "yes" })).toEqual(["a"]);
  });
  it("période", () => expect(ids({ from: "2026-12-05" })).toEqual(["a"]));
  it("sans filtre : tout", () => expect(ids({})).toHaveLength(3));
});
