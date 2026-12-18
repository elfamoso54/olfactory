import { CONFIDENCE_RANK, type Confidence, type NoteLayer, type ProviderFragrance } from "./types";

/** Ligne `catalog.fragrances` sous forme simplifiée, utilisée pour la fusion. */
export interface StoredFragrance {
  name: string;
  year: number | null;
  concentration: string | null;
  gender: string | null;
  family: string | null;
  subfamily: string | null;
  description: string | null;
  image_url: string | null;
  data_confidence: Confidence;
}

/**
 * Fusionne une fiche entrante avec la fiche existante.
 * Règle : une source plus fiable remplace ; sinon on ne fait que compléter les trous.
 * On n'écrase jamais une donnée existante par une valeur absente.
 */
export function mergeFragrance(existing: StoredFragrance | null, incoming: ProviderFragrance): StoredFragrance {
  const fresh: StoredFragrance = {
    name: incoming.name,
    year: incoming.year,
    concentration: incoming.concentration,
    gender: incoming.gender,
    family: incoming.family,
    subfamily: incoming.subfamily,
    description: incoming.description,
    image_url: incoming.imageUrl,
    data_confidence: incoming.confidence,
  };
  if (!existing) return fresh;

  const incomingWins = CONFIDENCE_RANK[incoming.confidence] > CONFIDENCE_RANK[existing.data_confidence];
  const pick = <K extends keyof StoredFragrance>(k: K): StoredFragrance[K] => {
    const a = existing[k];
    const b = fresh[k];
    if (incomingWins) return (b ?? a) as StoredFragrance[K];
    return (a ?? b) as StoredFragrance[K];
  };

  return {
    name: pick("name"),
    year: pick("year"),
    concentration: pick("concentration"),
    gender: pick("gender"),
    family: pick("family"),
    subfamily: pick("subfamily"),
    description: pick("description"),
    image_url: pick("image_url"),
    data_confidence: incomingWins ? incoming.confidence : existing.data_confidence,
  };
}

/** Faut-il remplacer la pyramide existante par celle de la source entrante ? */
export function shouldReplaceNotes(
  existingCount: number,
  existingConfidence: Confidence | null,
  incoming: ProviderFragrance,
): boolean {
  const incomingCount = (Object.keys(incoming.notes) as NoteLayer[]).reduce((s, k) => s + incoming.notes[k].length, 0);
  if (incomingCount === 0) return false;
  if (existingCount === 0 || existingConfidence === null) return true;
  return CONFIDENCE_RANK[incoming.confidence] > CONFIDENCE_RANK[existingConfidence];
}
