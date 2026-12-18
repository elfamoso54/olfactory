import { describe, expect, it } from "vitest";
import { mergeFragrance, shouldReplaceNotes, type StoredFragrance } from "./merge";
import { emptyNotes, type ProviderFragrance } from "./types";

const incoming = (over: Partial<ProviderFragrance> = {}): ProviderFragrance => ({
  provider: "noteboxd",
  externalId: "x",
  sourceUrl: null,
  confidence: "community",
  name: "Layton",
  brand: "Parfums de Marly",
  year: 2016,
  concentration: "EDP",
  gender: "masculine",
  family: "Ambrée",
  subfamily: null,
  description: null,
  imageUrl: "https://img/layton.webp",
  perfumers: [],
  notes: emptyNotes(),
  accords: [],
  raw: null,
  ...over,
});

const stored: StoredFragrance = {
  name: "Layton",
  year: null,
  concentration: "EDP",
  gender: null,
  family: "Oriental",
  subfamily: "Épicé",
  description: "Texte officiel",
  image_url: null,
  data_confidence: "verified",
};

describe("mergeFragrance", () => {
  it("source moins fiable : complète seulement les trous", () => {
    const m = mergeFragrance(stored, incoming());
    expect(m.family).toBe("Oriental");
    expect(m.year).toBe(2016);
    expect(m.image_url).toBe("https://img/layton.webp");
    expect(m.data_confidence).toBe("verified");
  });
  it("source plus fiable : remplace, sans effacer par du vide", () => {
    const m = mergeFragrance({ ...stored, data_confidence: "community" }, incoming({ confidence: "verified", family: "Boisée", description: null }));
    expect(m.family).toBe("Boisée");
    expect(m.description).toBe("Texte officiel");
    expect(m.data_confidence).toBe("verified");
  });
});

describe("shouldReplaceNotes", () => {
  const withNotes = incoming({ notes: { ...emptyNotes(), top: ["Pomme"] } });
  it("remplit une pyramide vide", () => expect(shouldReplaceNotes(0, "verified", withNotes)).toBe(true));
  it("ne remplace pas une pyramide officielle par une communautaire", () => expect(shouldReplaceNotes(5, "verified", withNotes)).toBe(false));
  it("ignore une source sans notes", () => expect(shouldReplaceNotes(0, null, incoming())).toBe(false));
});
