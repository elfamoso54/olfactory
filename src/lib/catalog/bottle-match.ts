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

/** Résultat d'une recherche d'images sur le web. */
export interface WebImage {
  url: string;
  title: string;
  source: string; // domaine ou nom du site
  width?: number | null;
  height?: number | null;
  thumb?: string | null; // vignette servie par le moteur de recherche (toujours téléchargeable, plus petite)
}

/** Mots qui signalent une déclinaison (un autre parfum) s'ils ne sont pas dans le nom recherché. */
const FLANKERS = new Set(
  "intense elixir extreme absolu absolue nuit night noir black sport fraiche fresh cologne parfum extrait le leau eau privee prive royal gold platinum limited collector edition tester coffret set gift miniature mini travel deodorant deo body lotion gel shower soap candle bougie hair".split(
    " ",
  ),
);

/** Revendeurs reconnus : leurs fiches produit montrent le bon flacon, sur fond blanc. */
const TRUSTED = [
  "sephora", "nocibe", "marionnaud", "douglas", "flaconi", "notino", "galerieslafayette", "printemps", "bonmarche", "jovoy",
  "lunaparfums", "harrods", "selfridges", "libertylondon", "saksfifthavenue", "nordstrom", "bloomingdales", "neimanmarcus",
  "bergdorfgoodman", "luckyscent", "twisted-lily", "aedes", "fragrancenet", "perfumesclub", "parfumdreams", "mytheresa",
  "lookfantastic", "feelunique", "beautysuccess", "origines-parfums", "incenza", "fragrancebuy", "essenza-nobile", "ausliebezumduft",
];
const GENERIC_FILE = new Set(["live", "media", "swatch", "hero", "zoom", "detail", "pdp", "sku", "packshot", "primary", "alt", "front", "main", "product", "packshot", "bottle", "flacon", "image", "photo", "default", "large", "zoom", "original", "white", "box", "with", "parfum", "perfume", "fragrance", "eau", "edp", "edt"]);
const isTrusted = (source: string) => {
  const s = source.toLowerCase().replace(/\s/g, "");
  return TRUSTED.some((t) => s.includes(t));
};

/**
 * Choisit une photo de flacon parmi des résultats web : le nom complet et la marque doivent figurer
 * dans le titre (ou l'adresse), sans mot de déclinaison en trop ni accessoire (coffret, bougie…).
 * Les photos du site de la marque passent en premier. Rend null plutôt qu'une photo douteuse.
 */
export function pickWebImage(results: WebImage[], target: { brand: string; name: string; concentration: string | null }): string | null {
  return rankWebImages(results, target)[0] ?? null;
}

/** Tous les candidats acceptables, du plus sûr au moins sûr. */
export function rankWebImages(results: WebImage[], target: { brand: string; name: string; concentration: string | null }): string[] {
  return rankWebCandidates(results, target).map((c) => c.url);
}

/** Candidat retenu : adresse de l'image et page d'où elle vient (utile au téléchargement). */
export interface WebCandidate {
  url: string;
  referer: string | null;
  thumb: string | null;
  score: number;
  i: number;
}

/** Comme rankWebImages, avec la page d'origine de chaque image. */
export function rankWebCandidates(results: WebImage[], target: { brand: string; name: string; concentration: string | null }): WebCandidate[] {
  const nameWords = words(target.name);
  const brandWords = words(target.brand);
  if (!nameWords.length) return [];
  const allowedFlankers = new Set(normalize(`${target.name} ${target.concentration ?? ""}`).split(" "));
  const brandSlug = normalize(target.brand).replace(/ /g, "");
  const flanker = (ws: string[]) => ws.some((w) => FLANKERS.has(w) && !allowedFlankers.has(w) && !["eau", "parfum", "le", "l", "leau", "de"].includes(w));

  const ranked: WebCandidate[] = [];
  results.forEach((r, i) => {
    if (!/^https:\/\//.test(r.url)) return;
    if ((r.width && r.width < 300) || (r.height && r.height < 300)) return;
    // Le nom du parfum doit figurer dans l'adresse même de l'image : le titre d'une page
    // (qui montre aussi d'autres flacons) ne suffit pas à garantir que c'est le bon.
    let path = r.url;
    try {
      path = decodeURIComponent(new URL(r.url).pathname);
    } catch {
      // adresse déjà décodée
    }
    const urlWords = normalize(path.replace(/[-_/.+]/g, " ")).split(" ");
    const inUrl = new Set(urlWords);
    const titleWords = normalize(r.title).split(" ");
    // Domaine du site (et non l'adresse complète de la page : un revendeur y met aussi le nom de la marque)
    const host = (r.source.match(/https?:\/\/([^\s/]+)/)?.[1] ?? r.source).toLowerCase().replace(/^www\./, "");
    const label = r.source.replace(/https?:\/\/\S+/g, "").trim();
    const flat = (v: string) => normalize(v).replace(/ /g, "");
    const official = flat(host.replace(/[.-]/g, " ")).includes(brandSlug) || (!!label && flat(label) === brandSlug);
    const trusted = isTrusted(host) || (!!label && isTrusted(label));
    // Sources admises : site de la marque ou revendeur reconnu (pas de revendeurs de décants ni de « dupes »)
    if (!official && !trusted) return;
    // Le nom doit figurer dans l'adresse de l'image ou dans le titre de la fiche produit (sources fiables seulement)
    const nameInUrl = nameWords.every((w) => inUrl.has(w));
    const nameInTitle = nameWords.every((w) => titleWords.includes(w));
    // Titre seul : le nom de fichier ne doit pas désigner autre chose (ex. « oud-maracuja.png » sur la page d'Hibiscus)
    const file = normalize((path.split("/").pop() ?? "").replace(/\.[a-z0-9]+$/i, "").replace(/[-_.+]/g, " ")).split(" ");
    const neutralFile = file.every((w) => w.length < 4 || /\d/.test(w) || GENERIC_FILE.has(w) || brandWords.includes(w));
    if (!nameInUrl && !(nameInTitle && neutralFile)) return;
    const have = new Set([...urlWords, ...titleWords]);
    if (!brandWords.every((w) => have.has(w)) && !official) return;
    // Autre concentration (ex. l'Extrait quand on cherche l'Eau de parfum) : même flacon le plus souvent, mais en dernier recours
    const wantExtrait = /extrait|extract/i.test(`${target.name} ${target.concentration ?? ""}`);
    const otherConcentration = !wantExtrait && /extrait|extract/i.test(`${r.title} ${path}`);
    if (flanker(titleWords) || flanker(urlWords)) return;
    // Déclinaison collée au nom (« Angels' Share Paradis », « … on the Rocks ») : un autre parfum
    if (followedByOther(titleWords, nameWords, brandWords) || followedByOther(file, nameWords, brandWords)) return;
    if (/coffret|gift|\bset\b|candle|bougie|lotion|shower|deodorant|echantillon|sample|miniature|decant|carafe|refill|recharge|body|corps|hair|cheveux|dupe|inspired|alternative|ml sprays/i.test(`${r.title} ${path}`)) return;
    let score = 1;
    if (official) score += 2; // site officiel
    if (nameInUrl) score += 1;
    if (otherConcentration) score -= 2;
    if (r.width && r.height && r.height >= r.width) score += 0.5; // cadrage portrait de flacon
    if (/box|ambi|lifestyle|model|mood|campaign|pyramide/i.test(path)) score -= 1.5; // boîte, mise en scène
    ranked.push({ url: r.url, thumb: r.thumb ?? null, referer: r.source.match(/https?:\/\/\S+/)?.[0] ?? null, score, i });
  });
  return ranked.sort((a, b) => b.score - a.score || a.i - b.i);
}

/** Mots qui peuvent suivre le nom sans changer de parfum (« Aventus by Creed », « Aventus | Parfum »). */
const AFTER_OK = new Set(["by", "par", "from", "chez", "x"]);

/** Le mot juste après le nom désigne-t-il une déclinaison ? (mot inconnu, ni générique, ni marque, ni format) */
function followedByOther(seq: string[], nameWords: string[], brandWords: string[]) {
  const ws = seq.filter(Boolean);
  for (let i = 0; i + nameWords.length <= ws.length; i++) {
    if (!nameWords.every((w, k) => ws[i + k] === w)) continue;
    const next = ws[i + nameWords.length];
    if (!next) return false;
    return !(GENERIC.has(next) || /\d/.test(next) || brandWords.includes(next) || AFTER_OK.has(next) || next.length < 2);
  }
  return false;
}
