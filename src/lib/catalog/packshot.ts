import sharp from "sharp";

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

/**
 * Vrai packshot de flacon ? Fond de studio uni (bords), puis forme de l'objet détouré :
 * - plus large que haut → flacon posé à côté de sa boîte, coffret, mise en scène ;
 * - haut de l'objet plein sur toute sa largeur → boîte (seule ou derrière le flacon), photo cadrée trop serré.
 * Un flacon a presque toujours un bouchon plus étroit que lui.
 */
export async function isBottlePackshot(input: Buffer, opts: { alreadyTrimmed?: boolean } = {}): Promise<boolean> {
  try {
    if (!opts.alreadyTrimmed && !(await hasCleanBackground(input))) return false;
    let data: Buffer = input;
    if (!opts.alreadyTrimmed) {
      const t = await sharp(input, { failOn: "none" }).flatten({ background: "#ffffff" }).trim({ threshold: 18 }).toBuffer({ resolveWithObject: true });
      data = t.data;
    }
    const meta = await sharp(data).metadata();
    const w = meta.width ?? 0;
    const h = meta.height ?? 0;
    if (!w || !h) return false;
    if (w / h > 1.02) return false; // plus large que haut
    const n = 60;
    const { data: px } = await sharp(data).flatten({ background: "#ffffff" }).resize(n, n, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const at = (x: number, y: number) => {
      const o = (y * n + x) * 3;
      return [px[o], px[o + 1], px[o + 2]];
    };
    const light = ([r, g, b]: number[]) => Math.min(r, g, b) > 205 && Math.max(r, g, b) - Math.min(r, g, b) < 18;
    // Haut de l'objet : un bouchon n'occupe qu'une partie de la largeur ; une boîte (seule ou derrière le flacon) la remplit
    let filled = 0;
    for (let y = 0; y < 3; y++) for (let x = 0; x < n; x++) if (!light(at(x, y))) filled++;
    if (filled / (3 * n) > 0.6) return false;
    return true;
  } catch {
    return false;
  }
}

