import { emptyNotes, type FragranceProvider, type ProviderFragrance, type ProviderSimilar, type SearchHit } from "../types";
import { cleanName, normalizeConcentration, toYear } from "../normalize";
import { fetchJson, first, list, names, obj, str } from "./http";

/**
 * Scento Perfume API — gratuite, sans clé.
 * Pyramides issues des listes publiées par les maisons ou revendeurs agréés → confiance « verified ».
 * Doc : https://www.scento.com/developers/perfume-api
 */
const BASE = "https://www.scento.com/api/perfume/v1";

/** L'identifiant Scento est le dernier segment de l'URL de la fiche (ex. « layton-parfums-de-marly »). */
export function scentoIdFromPage(page: unknown): string | null {
  const url = str(page);
  if (!url) return null;
  const seg = url.split("?")[0].replace(/\/+$/, "").split("/").pop();
  return seg || null;
}

export function parseScentoSearch(json: unknown): SearchHit[] {
  const detail = obj(obj(json)?.detail);
  return list(detail, "matches")
    .map(obj)
    .filter((m) => m && (str(m.kind) ?? "perfume") === "perfume")
    .map((m): SearchHit | null => {
      const externalId = scentoIdFromPage(first(m, "page", "url", "slug"));
      const name = str(m!.name);
      const brand = str(first(m, "house", "brand"));
      if (!externalId || !name || !brand) return null;
      return {
        provider: "scento",
        externalId,
        name: cleanName(name, brand),
        brand,
        family: str(m!.family),
        year: toYear(m!.year),
        imageUrl: null,
      };
    })
    .filter((h): h is SearchHit => h !== null);
}

export function parseScentoPortrait(externalId: string, json: unknown): ProviderFragrance | null {
  const root = obj(json);
  const d = obj(root?.detail);
  const name = str(d?.name);
  const brand = str(first(d, "house", "brand"));
  if (!d || !name || !brand) return null;

  const notes = emptyNotes();
  const pyramid = obj(d.pyramid);
  if (pyramid) {
    notes.top = names(first(pyramid, "top", "head"));
    notes.heart = names(first(pyramid, "heart", "middle"));
    notes.base = names(first(pyramid, "base"));
  }
  if (!notes.top.length && !notes.heart.length && !notes.base.length) notes.flat = names(d.notes);

  return {
    provider: "scento",
    externalId,
    sourceUrl: str(root?.scento_page),
    confidence: "verified",
    name: cleanName(name, brand),
    brand,
    year: toYear(d.year),
    concentration: normalizeConcentration(str(d.concentration)),
    gender: null,
    family: str(d.family),
    subfamily: str(d.subfamily),
    description: str(first(d, "character", "description")) ?? str(root?.lede),
    imageUrl: null,
    perfumers: names(first(d, "perfumers", "perfumer")),
    notes,
    accords: [],
    raw: json,
  };
}

export function parseScentoNeighbours(json: unknown): ProviderSimilar[] {
  const detail = obj(obj(json)?.detail);
  return list(detail, "neighbours")
    .map(obj)
    .map((n): ProviderSimilar | null => {
      const externalId = scentoIdFromPage(n?.page);
      const name = str(n?.name);
      const brand = str(n?.house);
      if (!externalId || !name || !brand) return null;
      const shared = names(n?.shared);
      return {
        externalId,
        name,
        brand,
        reason: shared.length ? `Notes communes : ${shared.join(", ")}` : str(n?.shared),
        score: null,
      };
    })
    .filter((s): s is ProviderSimilar => s !== null);
}

export const scentoProvider: FragranceProvider = {
  id: "scento",
  label: "Scento",
  isConfigured: () => true,
  async search(query, signal) {
    const json = await fetchJson("scento", `${BASE}/search?kind=perfume&q=${encodeURIComponent(query)}`, {}, signal);
    return parseScentoSearch(json);
  },
  async getFragrance(externalId, signal) {
    const json = await fetchJson("scento", `${BASE}/perfumes/${encodeURIComponent(externalId)}`, {}, signal);
    return json ? parseScentoPortrait(externalId, json) : null;
  },
  async getSimilar(externalId, signal) {
    const json = await fetchJson("scento", `${BASE}/perfumes/${encodeURIComponent(externalId)}/neighbours`, {}, signal);
    return json ? parseScentoNeighbours(json) : [];
  },
};
