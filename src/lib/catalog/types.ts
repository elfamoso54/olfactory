/** Modèle interne d'un parfum, indépendant de tout fournisseur. */

export type ProviderId = "tenml" | "scento" | "noteboxd";
export type Confidence = "verified" | "community" | "predicted";
export type NoteLayer = "top" | "heart" | "base" | "flat";

export const CONFIDENCE_RANK: Record<Confidence, number> = { predicted: 0, community: 1, verified: 2 };

/** Résultat de recherche léger, avant import dans notre base. */
export interface SearchHit {
  provider: ProviderId;
  externalId: string;
  name: string;
  brand: string;
  family: string | null;
  year: number | null;
  imageUrl: string | null;
}

/** Fiche complète telle que renvoyée par un fournisseur, déjà normalisée. Toute donnée absente vaut null. */
export interface ProviderFragrance {
  provider: ProviderId;
  externalId: string;
  sourceUrl: string | null;
  confidence: Confidence;
  name: string;
  brand: string;
  year: number | null;
  concentration: string | null;
  gender: string | null;
  family: string | null;
  subfamily: string | null;
  description: string | null;
  imageUrl: string | null;
  perfumers: string[];
  notes: Record<NoteLayer, string[]>;
  accords: { name: string; strength: number | null }[];
  raw: unknown;
}

export interface ProviderSimilar {
  externalId: string;
  name: string;
  brand: string;
  reason: string | null;
  score: number | null;
}

export interface FragranceProvider {
  readonly id: ProviderId;
  readonly label: string;
  isConfigured(): boolean;
  search(query: string, signal?: AbortSignal): Promise<SearchHit[]>;
  getFragrance(externalId: string, signal?: AbortSignal): Promise<ProviderFragrance | null>;
  getSimilar?(externalId: string, signal?: AbortSignal): Promise<ProviderSimilar[]>;
}

export class ProviderError extends Error {
  constructor(
    public readonly provider: ProviderId,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export function emptyNotes(): Record<NoteLayer, string[]> {
  return { top: [], heart: [], base: [], flat: [] };
}
