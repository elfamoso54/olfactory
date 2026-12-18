/** Normalise un texte pour la comparaison : minuscules, sans accents ni ponctuation. */
export function normalize(text: string | null | undefined): string {
  return (text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[æœøßł]/g, (c) => ({ æ: "ae", œ: "oe", ø: "o", ß: "ss", ł: "l" })[c] ?? c)
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const CONCENTRATIONS: [RegExp, string][] = [
  [/\b(extrait|parfum extrait|extrait de parfum|pure perfume)\b/, "Extrait"],
  [/\b(eau de parfum|edp)\b/, "EDP"],
  [/\b(eau de toilette|edt)\b/, "EDT"],
  [/\b(eau de cologne|edc|cologne)\b/, "Cologne"],
  [/\b(eau fraiche)\b/, "Eau Fraîche"],
  [/\b(parfum|perfume)\b/, "Parfum"],
];

/** Ramène les libellés de concentration à une forme commune (EDP, EDT…). */
export function normalizeConcentration(value: string | null | undefined): string | null {
  const n = normalize(value);
  if (!n) return null;
  for (const [re, label] of CONCENTRATIONS) if (re.test(n)) return label;
  return value?.trim() || null;
}

/** Retire de la fin du nom la marque ou la concentration parfois accolées par les sources. */
export function cleanName(name: string, brand: string): string {
  let out = name.trim();
  const b = brand.trim();
  if (b && out.toLowerCase().endsWith(` ${b.toLowerCase()}`)) out = out.slice(0, -b.length - 1).trim();
  if (b && out.toLowerCase().startsWith(`${b.toLowerCase()} `)) out = out.slice(b.length + 1).trim();
  return out;
}

/** Clé de dédoublonnage : un même parfum chez deux fournisseurs donne la même clé. */
export function dedupeKey(brand: string, name: string, concentration: string | null): string {
  return [normalize(brand), normalize(cleanName(name, brand)), normalize(normalizeConcentration(concentration))].join("|");
}

export function slugify(...parts: string[]): string {
  return normalize(parts.join(" ")).replace(/ /g, "-").slice(0, 120);
}

export function toYear(value: unknown): number | null {
  const n = typeof value === "string" ? parseInt(value, 10) : typeof value === "number" ? value : NaN;
  return Number.isInteger(n) && n >= 1500 && n <= 2100 ? n : null;
}
