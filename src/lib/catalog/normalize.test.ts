import { describe, expect, it } from "vitest";
import { cleanName, dedupeKey, normalize, normalizeConcentration, slugify, toYear } from "./normalize";

describe("normalize", () => {
  it("retire accents, casse et ponctuation", () => {
    expect(normalize("  Eau d'Hadrien — Annick GOUTAL ")).toBe("eau d hadrien annick goutal");
    expect(normalize("Kilian & Co")).toBe("kilian and co");
    expect(normalize("Œillet Bengale")).toBe("oeillet bengale");
  });
});

describe("normalizeConcentration", () => {
  it("unifie les libellés", () => {
    expect(normalizeConcentration("Eau de Parfum")).toBe("EDP");
    expect(normalizeConcentration("edt")).toBe("EDT");
    expect(normalizeConcentration("Extrait de Parfum")).toBe("Extrait");
    expect(normalizeConcentration(null)).toBeNull();
  });
});

describe("dedupeKey", () => {
  it("donne la même clé pour un même parfum venant de deux sources", () => {
    expect(dedupeKey("Parfums de Marly", "Layton", "Eau de Parfum")).toBe(dedupeKey("PARFUMS DE MARLY", "Layton Parfums de Marly", "EDP"));
  });
  it("distingue deux concentrations", () => {
    expect(dedupeKey("Dior", "Sauvage", "EDT")).not.toBe(dedupeKey("Dior", "Sauvage", "EDP"));
  });
});

describe("cleanName / slugify / toYear", () => {
  it("retire la marque accolée au nom", () => {
    expect(cleanName("Aventus Creed", "Creed")).toBe("Aventus");
    expect(cleanName("Creed Aventus", "Creed")).toBe("Aventus");
  });
  it("produit un slug lisible", () => {
    expect(slugify("Maison Francis Kurkdjian", "Baccarat Rouge 540")).toBe("maison-francis-kurkdjian-baccarat-rouge-540");
  });
  it("rejette les années absurdes", () => {
    expect(toYear("2016")).toBe(2016);
    expect(toYear(0)).toBeNull();
    expect(toYear("inconnue")).toBeNull();
  });
});
