import { describe, expect, it } from "vitest";
import { parseScentoNeighbours, parseScentoPortrait, parseScentoSearch, scentoIdFromPage } from "./scento";
import { parseNoteboxdProfile, parseNoteboxdSearch } from "./noteboxd";

/* Échantillons construits d'après la documentation publique des sources (formes, pas données réelles). */

describe("Scento", () => {
  it("extrait l'identifiant de l'URL de fiche", () => {
    expect(scentoIdFromPage("https://www.scento.com/perfumes/layton-parfums-de-marly?lang=fr")).toBe("layton-parfums-de-marly");
  });

  it("lit la recherche et ignore maisons et matières", () => {
    const hits = parseScentoSearch({
      folio: "perfume-search",
      detail: {
        matches: [
          { kind: "perfume", name: "Aventus", house: "Creed", family: "Chypre", page: "https://www.scento.com/perfumes/aventus-creed" },
          { kind: "house", name: "Creed", page: "https://www.scento.com/houses/creed" },
        ],
      },
    });
    expect(hits).toEqual([
      { provider: "scento", externalId: "aventus-creed", name: "Aventus", brand: "Creed", family: "Chypre", year: null, imageUrl: null },
    ]);
  });

  it("lit une fiche avec pyramide", () => {
    const f = parseScentoPortrait("layton-parfums-de-marly", {
      lede: "Une pomme épicée sur un fond vanillé.",
      scento_page: "https://www.scento.com/perfumes/layton-parfums-de-marly",
      detail: {
        name: "Layton",
        house: "Parfums de Marly",
        year: 2016,
        perfumer: null,
        concentration: "Eau de Parfum",
        family: "Ambrée",
        pyramid: { top: ["Pomme", "Lavande"], heart: [{ name: "Géranium" }], base: ["Vanille"] },
      },
    });
    expect(f?.confidence).toBe("verified");
    expect(f?.concentration).toBe("EDP");
    expect(f?.perfumers).toEqual([]);
    expect(f?.notes).toEqual({ top: ["Pomme", "Lavande"], heart: ["Géranium"], base: ["Vanille"], flat: [] });
    expect(f?.description).toBe("Une pomme épicée sur un fond vanillé.");
  });

  it("renvoie null si la fiche est incomplète", () => {
    expect(parseScentoPortrait("x", { detail: { name: "Sans marque" } })).toBeNull();
  });

  it("lit les voisins avec leur raison", () => {
    const s = parseScentoNeighbours({
      detail: { neighbours: [{ name: "Pegasus", house: "Parfums de Marly", page: "/perfumes/pegasus-parfums-de-marly", shared: ["Vanille", "Lavande"] }] },
    });
    expect(s[0]).toMatchObject({ externalId: "pegasus-parfums-de-marly", reason: "Notes communes : Vanille, Lavande" });
  });
});

describe("Noteboxd (lecture tolérante)", () => {
  it("lit une recherche dans une enveloppe data", () => {
    const hits = parseNoteboxdSearch({ data: [{ type: "fragrance", id: "frg_1", name: "Baccarat Rouge 540", brand: { name: "Maison Francis Kurkdjian" } }, { type: "brand", id: "b1", name: "MFK" }] });
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ externalId: "frg_1", brand: "Maison Francis Kurkdjian" });
  });

  it("lit une fiche avec notes middle et accords en pourcentage", () => {
    const f = parseNoteboxdProfile("frg_1", {
      fragrance: {
        name: "Baccarat Rouge 540",
        brand: "Maison Francis Kurkdjian",
        releaseYear: 2015,
        perfumers: [{ name: "Francis Kurkdjian" }],
        notes: { top: ["Safran"], middle: ["Jasmin"], base: ["Ambre gris"] },
        accords: [{ name: "Ambré", percentage: 100 }, { name: "Boisé", strength: 0.6 }, "Sucré"],
      },
    });
    expect(f?.confidence).toBe("community");
    expect(f?.year).toBe(2015);
    expect(f?.perfumers).toEqual(["Francis Kurkdjian"]);
    expect(f?.notes.heart).toEqual(["Jasmin"]);
    expect(f?.accords).toEqual([
      { name: "Ambré", strength: 1 },
      { name: "Boisé", strength: 0.6 },
      { name: "Sucré", strength: null },
    ]);
  });
});

import { parseTenmlPerfume, parseTenmlSearch, parseTenmlSimilar, splitConcentration } from "./tenml";

describe("10ML", () => {
  it("sépare la concentration du nom", () => {
    expect(splitConcentration("Hibiscus Mahajád EDP")).toEqual({ name: "Hibiscus Mahajád", concentration: "EDP" });
    expect(splitConcentration("Aventus")).toEqual({ name: "Aventus", concentration: null });
  });

  it("lit la recherche", () => {
    const hits = parseTenmlSearch({ results: [{ id: "maison-crivelli-hibiscus-mahajad-edp", name: "Hibiscus Mahajád EDP", house: "Maison Crivelli", family: "Floral woody" }] });
    expect(hits[0]).toMatchObject({ provider: "tenml", externalId: "maison-crivelli-hibiscus-mahajad-edp", brand: "Maison Crivelli" });
  });

  it("lit une fiche détaillée sans rien inventer", () => {
    const json = {
      found: true,
      perfume: {
        id: "x", name: "Hibiscus Mahajád EDP", house: "Maison Crivelli", gender: "unisex", family: "Floral woody",
        accords: ["floral", "woody"], key_notes: ["damask rose"], character: "A vivid hibiscus.", concentration: "EDP",
        pyramid: { top: ["black currant", "hibiscus"], heart: ["damask rose"], base: ["leather"] },
      },
      similar: [{ id: "y", name: "Ibisco Nirvana", house: "Paris Corner", shared_notes: ["hibiscus"] }],
    };
    const f = parseTenmlPerfume("x", json)!;
    expect(f).toMatchObject({ name: "Hibiscus Mahajád", concentration: "EDP", year: null, imageUrl: null });
    expect(f.notes.top).toEqual(["Black currant", "Hibiscus"]);
    expect(f.accords).toEqual([{ name: "Floral", strength: null }, { name: "Woody", strength: null }]);
    expect(parseTenmlSimilar(json)[0]).toMatchObject({ externalId: "y", reason: "Notes communes : hibiscus" });
    expect(parseTenmlPerfume("z", { found: false })).toBeNull();
  });
});
