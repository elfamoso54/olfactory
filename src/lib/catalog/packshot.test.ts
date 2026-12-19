import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { isBottlePackshot } from "./packshot";

/** Dessine des formes sombres sur fond blanc (ou coloré) : un vrai test visuel, sans photo externe. */
async function scene(shapes: string, bg = "#ffffff", w = 600, h = 800) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${bg}"/>${shapes}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}
const bottle = (x: number, y: number, s = 1) =>
  `<rect x="${x + 70 * s}" y="${y}" width="${60 * s}" height="${70 * s}" fill="#222"/><rect x="${x}" y="${y + 70 * s}" width="${200 * s}" height="${300 * s}" rx="${20 * s}" fill="#b4562a"/>`;

describe("isBottlePackshot", () => {
  it("accepte un flacon seul sur fond blanc", async () => {
    expect(await isBottlePackshot(await scene(bottle(200, 200)))).toBe(true);
  });
  it("refuse une boîte seule (rectangle plein)", async () => {
    expect(await isBottlePackshot(await scene(`<rect x="150" y="120" width="300" height="560" fill="#ddd" stroke="#333" stroke-width="6"/><rect x="170" y="140" width="260" height="520" fill="#1f5fbf"/>`))).toBe(false);
  });
  it("refuse un flacon posé à côté de sa boîte", async () => {
    expect(await isBottlePackshot(await scene(`<rect x="40" y="250" width="320" height="400" fill="#111"/>${bottle(380, 280, 0.9)}`, "#ffffff", 800, 800))).toBe(false);
  });
  it("refuse une photo sur fond coloré", async () => {
    expect(await isBottlePackshot(await scene(bottle(200, 200), "#2a5bd7"))).toBe(false);
  });
  it("refuse un flacon devant sa boîte (coins hauts pleins)", async () => {
    expect(await isBottlePackshot(await scene(`<rect x="160" y="100" width="300" height="420" fill="#555"/>${bottle(120, 300, 0.8)}`))).toBe(false);
  });
});
