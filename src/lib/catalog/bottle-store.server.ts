import "server-only";
import sharp from "sharp";
import { createCatalogAdminClient } from "@/lib/supabase/admin.server";

const BUCKET = "bottles";
const MAX_INPUT = 10 * 1024 * 1024;

/**
 * Prépare une photo de flacon : recadre le fond uni autour du flacon (blanc des sites de marques),
 * garde la transparence, limite à 1400 px et encode en WebP.
 */
export async function prepareBottle(input: Buffer): Promise<Buffer> {
  const base = sharp(input, { failOn: "none" }).rotate();
  let img = base;
  try {
    const trimmed = await base.clone().trim({ threshold: 18 }).toBuffer({ resolveWithObject: true });
    // Ne garde le recadrage que s'il laisse une image raisonnable (évite de couper un flacon blanc)
    if (trimmed.info.width > 80 && trimmed.info.height > 80) img = sharp(trimmed.data);
  } catch {
    // image uniforme ou illisible : pas de recadrage
  }
  return img.resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 90 }).toBuffer();
}

/** Copie la photo dans notre stockage (elle n'expire plus) et l'attache à la fiche. */
export async function storeBottle(fragranceId: string, input: Buffer, tag: "own" | "obf" | "ai" | "web" = "own"): Promise<string> {
  const admin = createCatalogAdminClient();
  if (!admin) throw new Error("Clé serveur manquante.");
  const data = await prepareBottle(input);
  const path = `${fragranceId}/${tag}-${Date.now()}.webp`;
  const put = () => admin.storage.from(BUCKET).upload(path, data, { contentType: "image/webp", upsert: true, cacheControl: "31536000" });
  let { error } = await put();
  if (error) {
    await admin.storage.createBucket(BUCKET, { public: true });
    ({ error } = await put());
  }
  if (error) throw new Error("Envoi de la photo impossible.");
  const url = admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  const { error: dbError } = await admin.from("fragrances").update({ image_url: url }).eq("id", fragranceId);
  if (dbError) throw new Error("Enregistrement impossible.");
  return url;
}

function assertPublicHttps(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error("Lien invalide.");
  }
  if (url.protocol !== "https:") throw new Error("Le lien doit commencer par https://");
  const h = url.hostname;
  if (h === "localhost" || h.endsWith(".local") || /^(\d+\.){3}\d+$/.test(h) || h.includes(":")) throw new Error("Lien non accepté.");
  return url;
}

/** Fond uni clair ou transparent dans les quatre coins : photo « packshot », idéale sur l'ivoire. */
export async function hasCleanBackground(input: Buffer): Promise<boolean> {
  try {
    const { data, info } = await sharp(input, { failOn: "none" }).resize(48, 48, { fit: "fill" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const px = (x: number, y: number) => {
      const o = (y * info.width + x) * 4;
      return [data[o], data[o + 1], data[o + 2], data[o + 3]];
    };
    // Coins et milieux des bords : fond de studio uni et clair (blanc ou gris très pâle), pas une mise en scène
    const points = [
      [1, 1],
      [46, 1],
      [1, 46],
      [46, 46],
      [24, 1],
      [1, 24],
      [46, 24],
    ].map(([x, y]) => px(x, y));
    const opaque = points.filter(([, , , a]) => a >= 20);
    if (!opaque.length) return true;
    const light = opaque.every(([r, g, b]) => Math.min(r, g, b) > 205 && Math.max(r, g, b) - Math.min(r, g, b) < 16);
    const lum = opaque.map(([r, g, b]) => (r + g + b) / 3);
    return light && Math.max(...lum) - Math.min(...lum) < 18;
  } catch {
    return false;
  }
}

/** Télécharge une image (sans la ranger). */
export async function downloadImage(raw: string, referer?: string | null): Promise<Buffer> {
  const url = assertPublicHttps(raw);
  // Certains sites de marque refusent les requêtes sans en-têtes de navigateur : on envoie ceux d'un affichage normal de la page
  const get = (withReferer: boolean) =>
    fetch(url, {
      headers: {
        Accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8,*/*;q=0.5",
        "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        ...(withReferer && referer && /^https:\/\//.test(referer) ? { Referer: referer } : {}),
      },
      signal: AbortSignal.timeout(12000),
      redirect: "follow",
      cache: "no-store",
    });
  let res = await get(true).catch(() => null);
  if (!res || !res.ok) res = (await get(false).catch(() => null)) ?? res;
  if (!res) throw new Error("Impossible de télécharger l'image.");
  if (!res.ok) throw new Error(`Le site a refusé l'image (erreur ${res.status}).`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) throw new Error("Ce lien ne pointe pas vers une image. Fais un clic droit sur la photo > « Copier l'adresse de l'image ».");
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_INPUT) throw new Error("Image trop lourde (10 Mo maximum).");
  return buf;
}

/** Télécharge une image (lien collé par toi, ou source d'images) puis la range comme ci-dessus. */
export async function storeBottleFromUrl(fragranceId: string, raw: string, tag: "own" | "obf" | "ai" | "web" = "own"): Promise<string> {
  return storeBottle(fragranceId, await downloadImage(raw), tag);
}

/** Origine d'une image, lue dans son chemin de stockage ou son adresse. */
export function imageOrigin(url: string | null): "own" | "obf" | "ai" | "web" | "external" | null {
  if (!url) return null;
  const m = url.match(/\/bottles\/[^/]+\/(own|obf|ai|web)-\d+\.webp/);
  if (m) return m[1] as "own" | "obf" | "ai" | "web";
  if (url.includes("/bottles/")) return "own";
  if (url.startsWith("https://images.openbeautyfacts.org/")) return "obf";
  return "external";
}
