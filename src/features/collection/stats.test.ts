import { describe, expect, it } from "vitest";
import { computeCollectionStats, sortRows, type CollectionRow } from "./stats";

const row = (over: Partial<CollectionRow>): CollectionRow => ({
  id: Math.random().toString(),
  name: "X",
  brand: "B",
  family: null,
  price: null,
  purchased_on: null,
  status: "owned",
  ...over,
});

describe("computeCollectionStats", () => {
  const rows = [
    row({ name: "Aventus", brand: "Creed", family: "Chypre", price: 300, purchased_on: "2025-03-01" }),
    row({ name: "Layton", brand: "Parfums de Marly", family: "Ambrée", price: 200, purchased_on: "2026-01-10" }),
    row({ name: "Sauvage", brand: "Dior", family: null, price: null }),
    row({ name: "Revendu", brand: "Creed", price: 999, status: "sold" }),
  ];
  const s = computeCollectionStats(rows);

  it("ignore les flacons revendus ou terminés", () => expect(s.count).toBe(3));
  it("calcule valeur et moyenne sur les prix connus seulement", () => {
    expect(s.totalValue).toBe(500);
    expect(s.averagePrice).toBe(250);
    expect(s.pricedCount).toBe(2);
  });
  it("classe les plus chers et les derniers achats", () => {
    expect(s.mostExpensive.map((r) => r.name)).toEqual(["Aventus", "Layton"]);
    expect(s.latest.map((r) => r.name)).toEqual(["Layton", "Aventus"]);
  });
  it("signale la famille manquante au lieu de l'inventer", () => {
    expect(s.byFamily.find((f) => f.label === "Non renseignée")?.count).toBe(1);
  });
  it("collection vide : pas de moyenne", () => expect(computeCollectionStats([]).averagePrice).toBeNull());
});

describe("sortRows", () => {
  const rows = [row({ name: "b", price: 10 }), row({ name: "A", price: null }), row({ name: "c", price: 50 })];
  it("trie par prix décroissant, prix inconnus en dernier", () => expect(sortRows(rows, "price").map((r) => r.name)).toEqual(["c", "b", "A"]));
  it("trie alphabétiquement sans tenir compte de la casse", () => expect(sortRows(rows, "name").map((r) => r.name)).toEqual(["A", "b", "c"]));
});
