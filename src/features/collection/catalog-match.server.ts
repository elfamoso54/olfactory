import "server-only";
import { searchCatalog } from "@/lib/catalog/service";
import { normalize } from "@/lib/catalog/normalize";
import { splitConcentration } from "@/lib/catalog/providers/tenml";

export interface CatalogMatch {
  key: string; // « local:<id> » ou « <fournisseur>:<id externe> »
  name: string;
  brand: string;
  year: number | null;
  variant: string | null; // EDP, Extrait… quand la source le précise
  imageUrl: string | null;
}

/**
 * Fiches du catalogue qui correspondent à un parfum saisi à la main : même nom (sans accents ni casse)
 * et marque compatible (« Crivelli » ↔ « Maison Crivelli »). Rien d'approximatif.
 */
export async function findCatalogMatches(brand: string, name: string): Promise<CatalogMatch[]> {
  const res = await searchCatalog(`${brand} ${name}`).catch(() => null);
  if (!res) return [];
  const wantName = normalize(name);
  const wantBrand = normalize(brand).split(" ");
  const brandOk = (b: string) => {
    const have = normalize(b).split(" ");
    return wantBrand.every((w) => have.includes(w)) || have.every((w) => wantBrand.includes(w));
  };
  const variantOf = (id: string) => splitConcentration(id.replace(/-/g, " ")).concentration;
  const same = (n: string) => normalize(splitConcentration(n).name) === wantName;
  const out: CatalogMatch[] = [];
  for (const h of res.local) {
    if (!same(h.name) || !brandOk(h.brand)) continue;
    out.push({ key: `local:${h.id}`, name: splitConcentration(h.name).name, brand: h.brand, year: h.year, variant: splitConcentration(h.name).concentration, imageUrl: h.imageUrl });
  }
  for (const h of res.remote) {
    if (!same(h.name) || !brandOk(h.brand)) continue;
    out.push({ key: `${h.provider}:${h.externalId}`, name: splitConcentration(h.name).name, brand: h.brand, year: h.year, variant: splitConcentration(h.name).concentration ?? variantOf(h.externalId), imageUrl: h.imageUrl });
  }
  return out.slice(0, 4);
}
