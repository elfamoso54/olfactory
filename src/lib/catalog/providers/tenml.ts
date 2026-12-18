import { emptyNotes, type FragranceProvider, type ProviderFragrance, type ProviderSimilar, type SearchHit } from "../types";
import { cleanName, normalizeConcentration, toYear } from "../normalize";
import { fetchJson, first, list, names, obj, str } from "./http";

/**
 * 10ML Fragrance Index — gratuit, sans clé, usage commercial autorisé avec crédit
 * « Data: 10ML Fragrance Index » (https://10ml.com/perfume-api). 6 000+ parfums, 249 maisons.
 */
const BASE = "https://mcp.10ml.com/api/v1";
export const TENML_CREDIT_URL = "https://10ml.com/perfume-api";

/** « black currant » → « Black currant » (la source écrit tout en minuscules). */
const cap = (s: string) => s.charAt(0).toLocaleUpperCase("fr") + s.slice(1);
const caps = (v: unknown) => names(v).map(cap);

const CONC_SUFFIX = /\s+(EDP|EDT|EDC|Extrait|Extrait de Parfum|Parfum|Eau de Parfum|Eau de Toilette|Cologne|Elixir)$/i;

/** « Hibiscus Mahajád EDP » → { name: « Hibiscus Mahajád », concentration: « EDP » } */
export function splitConcentration(raw: string): { name: string; concentration: string | null } {
  const m = raw.match(CONC_SUFFIX);
  if (!m || m.index === 0) return { name: raw.trim(), concentration: null };
  return { name: raw.slice(0, m.index).trim(), concentration: normalizeConcentration(m[1]) };
}

export function parseTenmlSearch(json: unknown): SearchHit[] {
  return list(json, "results")
    .map(obj)
    .map((r): SearchHit | null => {
      const externalId = str(r?.id);
      const name = str(r?.name);
      const brand = str(r?.house);
      if (!externalId || !name || !brand) return null;
      return { provider: "tenml", externalId, name: cleanName(name, brand), brand, family: str(r?.family), year: toYear(r?.year), imageUrl: null };
    })
    .filter((h): h is SearchHit => h !== null);
}

export function parseTenmlPerfume(externalId: string, json: unknown): ProviderFragrance | null {
  const root = obj(json);
  if (root?.found === false) return null;
  const p = obj(root?.perfume);
  const rawName = str(p?.name);
  const brand = str(p?.house);
  if (!p || !rawName || !brand) return null;
  const split = splitConcentration(cleanName(rawName, brand));

  const notes = emptyNotes();
  const pyramid = obj(p.pyramid);
  if (pyramid) {
    notes.top = caps(pyramid.top);
    notes.heart = caps(first(pyramid, "heart", "middle"));
    notes.base = caps(pyramid.base);
  }
  if (!notes.top.length && !notes.heart.length && !notes.base.length) notes.flat = caps(p.key_notes);

  // Accords listés du plus au moins marqué, sans valeur chiffrée : on ne l'invente pas.
  const accords = caps(p.accords).map((name) => ({ name, strength: null }));

  return {
    provider: "tenml",
    externalId,
    sourceUrl: TENML_CREDIT_URL,
    confidence: "community",
    name: split.name,
    brand,
    year: toYear(p.year),
    concentration: normalizeConcentration(str(p.concentration)) ?? split.concentration,
    gender: str(p.gender),
    family: str(p.family),
    subfamily: null,
    description: str(p.character),
    imageUrl: null,
    perfumers: names(p.perfumers),
    notes,
    accords,
    raw: json,
  };
}

export function parseTenmlSimilar(json: unknown): ProviderSimilar[] {
  return list(json, "similar")
    .map(obj)
    .map((s): ProviderSimilar | null => {
      const externalId = str(s?.id);
      const name = str(s?.name);
      const brand = str(s?.house);
      if (!externalId || !name || !brand) return null;
      const shared = names(s?.shared_notes);
      return { externalId, name, brand, reason: shared.length ? `Notes communes : ${shared.join(", ")}` : str(s?.closeness), score: null };
    })
    .filter((s): s is ProviderSimilar => s !== null);
}

const get = (id: string, signal?: AbortSignal) =>
  fetchJson("tenml", `${BASE}/perfumes/${encodeURIComponent(id)}?format=detailed`, {}, signal);

export const tenmlProvider: FragranceProvider = {
  id: "tenml",
  label: "10ML Fragrance Index",
  isConfigured: () => true,
  async search(query, signal) {
    return parseTenmlSearch(await fetchJson("tenml", `${BASE}/perfumes?q=${encodeURIComponent(query)}&limit=20`, {}, signal));
  },
  async getFragrance(externalId, signal) {
    const json = await get(externalId, signal);
    return json ? parseTenmlPerfume(externalId, json) : null;
  },
  async getSimilar(externalId, signal) {
    const json = await get(externalId, signal);
    return json ? parseTenmlSimilar(json) : [];
  },
};
