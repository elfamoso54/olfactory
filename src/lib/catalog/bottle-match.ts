import { normalize, normalizeConcentration } from "./normalize";

/** Fiche produit d'Open Beauty Facts (base ouverte, photos sous licence CC BY-SA). */
export interface ObfProduct {
  product_name?: string;
  brands?: string;
  image_front_url?: string;
}

/** Mots qui décrivent le flacon ou la forme, pas le parfum : ignorés à la comparaison. */
const GENERIC = new Set(
  "eau de du la le les des d l toilette parfum perfume cologne edt edp edc extrait spray vaporisateur vapo natural ml refill recharge flacon bottle for him her pour homme femme men women man woman new limited edition".split(
    " ",
  ),
);

function words(text: string) {
  return normalize(text)
    .split(" ")
    .filter((w) => w && !GENERIC.has(w) && !/^\d+$/.test(w));
}

/**
 * Choisit la photo la plus sûre pour un parfum : le nom doit être là en entier,
 * la marque aussi, et un mot en trop (« Intense », « Vetiver »…) signale une déclinaison.
 * Rend null plutôt qu'une photo douteuse.
 */
export function pickBottleImage(
  products: ObfProduct[],
  target: { brand: string; name: string; concentration: string | null },
  allowedUrl: RegExp = /^https:\/\/images\.openbeautyfacts\.org\//,
): string | null {
  const nameWords = words(target.name);
  const brandWords = words(target.brand);
  if (!nameWords.length) return null;
  const wanted = normalizeConcentration(target.concentration);

  let best: { url: string; score: number } | null = null;
  for (const p of products) {
    const url = p.image_front_url;
    if (!url || !allowedUrl.test(url)) continue;
    const label = `${p.brands ?? ""} ${p.product_name ?? ""}`;
    const have = new Set(words(label));
    const inName = new Set(words(p.product_name ?? ""));
    if (!nameWords.every((w) => inName.has(w))) continue; // le nom doit figurer dans l'intitulé du produit
    const brandOk = brandWords.every((w) => have.has(w));
    if (!brandOk && !nameWords.some((w) => brandWords.includes(w))) continue;
    const extra = [...have].filter((w) => !nameWords.includes(w) && !brandWords.includes(w));
    if (extra.length) continue; // déclinaison probable
    let score = 1;
    const conc = normalizeConcentration(normalize(p.product_name ?? ""));
    if (wanted && conc === wanted) score += 1;
    if (wanted && conc && conc !== wanted) score -= 0.5;
    if (!best || score > best.score) best = { url, score };
  }
  return best?.url ?? null;
}
