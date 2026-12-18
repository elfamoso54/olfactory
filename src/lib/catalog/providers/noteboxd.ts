import "server-only";
import { emptyNotes, type FragranceProvider, type ProviderFragrance, type ProviderSimilar, type SearchHit } from "../types";
import { cleanName, normalizeConcentration, toYear } from "../normalize";
import { fetchJson, first, list, names, num, obj, str, type Json } from "./http";

/**
 * Noteboxd Public API — compte gratuit (quota journalier), clé « nb_live_… ».
 * Données communautaires → confiance « community ».
 * La spec OpenAPI publique ne détaille pas les champs : la lecture est volontairement tolérante
 * et doit être validée avec une vraie clé (voir docs/data-providers.md).
 */
const BASE = "https://api.noteboxd.com/v1";

function key() {
  return process.env.NOTEBOXD_API_KEY ?? "";
}

function hitFrom(o: Json | null): SearchHit | null {
  if (!o) return null;
  const type = str(first(o, "type", "kind", "entity"));
  if (type && !/fragrance|perfume/i.test(type)) return null;
  const externalId = str(first(o, "id", "slug", "fragranceId"));
  const name = str(first(o, "name", "title"));
  const brand = str(first(o, "brand", "house", "brandName"));
  if (!externalId || !name || !brand) return null;
  return {
    provider: "noteboxd",
    externalId,
    name: cleanName(name, brand),
    brand,
    family: str(first(o, "family", "olfactoryFamily")),
    year: toYear(first(o, "year", "releaseYear", "launchYear")),
    imageUrl: str(first(o, "imageUrl", "image_url", "image", "thumbnail")),
  };
}

export function parseNoteboxdSearch(json: unknown): SearchHit[] {
  return list(json, "results", "data", "items", "fragrances")
    .map((r) => hitFrom(obj(obj(r)?.fragrance) ?? obj(r)))
    .filter((h): h is SearchHit => h !== null);
}

export function parseNoteboxdProfile(externalId: string, json: unknown): ProviderFragrance | null {
  const root = obj(json);
  const f = obj(first(root, "fragrance", "data")) ?? root;
  const name = str(first(f, "name", "title"));
  const brand = str(first(f, "brand", "house", "brandName"));
  if (!f || !name || !brand) return null;

  const notes = emptyNotes();
  const n = obj(first(f, "notes", "pyramid"));
  if (n) {
    notes.top = names(first(n, "top", "head"));
    notes.heart = names(first(n, "heart", "middle"));
    notes.base = names(first(n, "base"));
    if (!notes.top.length && !notes.heart.length && !notes.base.length) notes.flat = names(first(n, "all", "flat"));
  } else {
    notes.flat = names(first(f, "notes"));
  }

  const accords = list(first(f, "accords", "mainAccords"))
    .map((a) => {
      const label = str(a);
      if (!label) return null;
      const raw = num(first(obj(a), "strength", "score", "percentage", "value"));
      const strength = raw === null ? null : raw > 1 ? Math.min(raw / 100, 1) : raw;
      return { name: label, strength };
    })
    .filter((a): a is { name: string; strength: number | null } => a !== null);

  return {
    provider: "noteboxd",
    externalId,
    sourceUrl: str(first(f, "url", "webUrl")),
    confidence: "community",
    name: cleanName(name, brand),
    brand,
    year: toYear(first(f, "year", "releaseYear", "launchYear")),
    concentration: normalizeConcentration(str(first(f, "concentration", "type"))),
    gender: str(first(f, "gender")),
    family: str(first(f, "family", "olfactoryFamily")),
    subfamily: null,
    description: str(first(f, "description", "summary")),
    imageUrl: str(first(f, "imageUrl", "image_url", "image")),
    perfumers: names(first(f, "perfumers", "perfumer", "noses")),
    notes,
    accords,
    raw: json,
  };
}

export function parseNoteboxdSimilar(json: unknown): ProviderSimilar[] {
  return list(json, "similar", "results", "data", "items")
    .map((r): ProviderSimilar | null => {
      const o = obj(obj(r)?.fragrance) ?? obj(r);
      const hit = hitFrom(o);
      if (!hit) return null;
      const score = num(first(obj(r), "score", "similarity"));
      return {
        externalId: hit.externalId,
        name: hit.name,
        brand: hit.brand,
        reason: str(first(obj(r), "reason", "explanation")) ?? "Profil d'accords proche",
        score,
      };
    })
    .filter((s): s is ProviderSimilar => s !== null);
}

const auth = () => ({ headers: { Authorization: `Bearer ${key()}` } });

export const noteboxdProvider: FragranceProvider = {
  id: "noteboxd",
  label: "Noteboxd",
  isConfigured: () => key().startsWith("nb_"),
  async search(query, signal) {
    const json = await fetchJson("noteboxd", `${BASE}/search?type=fragrance&q=${encodeURIComponent(query)}`, auth(), signal);
    return parseNoteboxdSearch(json);
  },
  async getFragrance(externalId, signal) {
    const json = await fetchJson("noteboxd", `${BASE}/fragrances/${encodeURIComponent(externalId)}`, auth(), signal);
    return json ? parseNoteboxdProfile(externalId, json) : null;
  },
  async getSimilar(externalId, signal) {
    const json = await fetchJson("noteboxd", `${BASE}/fragrances/${encodeURIComponent(externalId)}/similar?limit=8`, auth(), signal);
    return json ? parseNoteboxdSimilar(json) : [];
  },
};
