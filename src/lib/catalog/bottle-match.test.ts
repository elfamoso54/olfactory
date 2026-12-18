import { describe, expect, it } from "vitest";
import { pickBottleImage } from "./bottle-match";

const img = (n: number) => `https://images.openbeautyfacts.org/images/products/${n}/front_fr.3.400.jpg`;
const products = [
  { brands: "HERMES", product_name: "Terre", image_front_url: img(1) },
  { brands: "Hermès", product_name: "Hermes Terre D'Hermes Eau Intense Vetiver - Eau de Parfum 100ml", image_front_url: img(2) },
  { product_name: "Terre d'Hermes", image_front_url: img(3) },
  { product_name: "Hermès Terre d'Hermès Eau de Toilette", image_front_url: img(4) },
  { product_name: "Hermes Terre D'Hermes - Eau de Toilette 100ml" },
];

describe("pickBottleImage", () => {
  it("prend le produit exact, concentration comprise, et écarte les déclinaisons", () => {
    expect(pickBottleImage(products, { brand: "Hermès", name: "Terre d'Hermès", concentration: "Eau de toilette" })).toBe(img(4));
  });
  it("n'accepte pas une déclinaison pour l'original", () => {
    expect(pickBottleImage([products[1]], { brand: "Hermès", name: "Terre d'Hermès", concentration: null })).toBeNull();
  });
  it("refuse un nom incomplet", () => {
    expect(pickBottleImage([products[0]], { brand: "Hermès", name: "Terre d'Hermès", concentration: null })).toBeNull();
  });
  it("ignore les URL d'autres domaines", () => {
    expect(pickBottleImage([{ product_name: "Hermès Terre d'Hermès", image_front_url: "https://evil.example/x.jpg" }], { brand: "Hermès", name: "Terre d'Hermès", concentration: null })).toBeNull();
  });
});

describe("pickBottleImage (autre source)", () => {
  it("accepte un autre domaine si on l'autorise", () => {
    const p = [{ product_name: "Aventus", brands: "Creed", image_front_url: "https://cdn.example.com/a.webp" }];
    const t = { brand: "Creed", name: "Aventus", concentration: null };
    expect(pickBottleImage(p, t)).toBeNull();
    expect(pickBottleImage(p, t, /^https:\/\//)).toBe("https://cdn.example.com/a.webp");
  });
});

import { pickWebImage, rankWebImages } from "./bottle-match";

describe("pickWebImage", () => {
  const t = { brand: "Maison Crivelli", name: "Hibiscus Mahajád", concentration: "EDP" };
  it("préfère le site de la marque et refuse coffrets et déclinaisons", () => {
    const url = pickWebImage(
      [
        { url: "https://shop.example/coffret.jpg", title: "Coffret Hibiscus Mahajád Maison Crivelli", source: "shop.example", width: 800, height: 800 },
        { url: "https://shop.example/elixir.jpg", title: "Hibiscus Mahajád Elixir - Maison Crivelli", source: "shop.example", width: 800, height: 800 },
        { url: "https://retail.example/maison-crivelli-hibiscus-mahajad-edp.jpg", title: "Maison Crivelli Hibiscus Mahajád Eau de Parfum 50ml", source: "sephora.fr", width: 900, height: 900 },
        { url: "https://www.maisoncrivelli.com/img/hibiscus-mahajad.png", title: "Hibiscus Mahajád", source: "maisoncrivelli.com", width: 1000, height: 1200 },
        { url: "https://www.maisoncrivelli.com/img/oud-maracuja.png", title: "Hibiscus Mahajád | Maison Crivelli", source: "maisoncrivelli.com", width: 1000, height: 1200 },
      ],
      t,
    );
    expect(url).toBe("https://www.maisoncrivelli.com/img/hibiscus-mahajad.png");
  });
  it("refuse une image dont l'adresse ne nomme pas le parfum (autre flacon de la page)", () => {
    expect(pickWebImage([{ url: "https://www.maisoncrivelli.com/img/oud-maracuja.png", title: "Hibiscus Mahajád", source: "maisoncrivelli.com" }], t)).toBeNull();
  });
  it("accepte la photo de la marque titrée au nom du parfum, Extrait en dernier recours", () => {
    expect(
      pickWebImage(
        [
          { url: "https://cdn.flaconi.net/p/3770014898890_c_live.jpg", title: "Maison Crivelli Hibiscus Mahajád Extrait de Parfum", source: "flaconi https://www.flaconi.fr/x.html" },
          { url: "https://maisoncrivelli.com/cdn/shop/files/HM-100ml-BOX-1046x1197.png", title: "Hibiscus Mahajád - 100 ml", source: "Maison Crivelli https://maisoncrivelli.com/fr-fr/products/hibiscus-mahajad" },
        ],
        t,
      ),
    ).toContain("HM-100ml");
  });
  it("refuse une déclinaison collée au nom (Paradis, on the Rocks)", () => {
    const k = { brand: "Kilian Paris", name: "Angels' Share", concentration: "EDP" };
    const src = "KILIAN PARIS https://www.bykilian.fr/product/1";
    expect(
      rankWebImages(
        [
          { url: "https://m.bykilian.fr/p/kl_sku_N0NQ01_0.jpg", title: "Angels' Share Paradis - 50 ml parfum", source: src },
          { url: "https://m.bykilian.fr/p/kl_sku_N0ZL01_0.jpg", title: "Angels' Share on the Rocks - 100 ml parfum", source: src },
          { url: "https://m.bykilian.fr/p/kl_sku_N3KC01_0.jpg", title: "Angels' Share - 250 ml carafe", source: src },
          { url: "https://m.bykilian.fr/p/kl_sku_N4TM01_0.jpg", title: "Angels' Share - 100 ml parfum", source: src },
        ],
        k,
      ),
    ).toEqual(["https://m.bykilian.fr/p/kl_sku_N4TM01_0.jpg"]);
  });
  it("refuse les sites inconnus (décants, « dupes »)", () => {
    expect(pickWebImage([{ url: "https://amaru.example/hibiscus-mahajad.jpg", title: "Hibiscus Mahajád Maison Crivelli 50ml", source: "AmaruParis" }], t)).toBeNull();
  });
  it("ne prend pas un revendeur pour la marque à cause de l'adresse de sa page", () => {
    expect(pickWebImage([{ url: "https://cdn.amaru.example/hibiscus-mahajad.png", title: "Hibiscus Mahajád", source: "AmaruParis https://amaruparis.com/products/maison-crivelli-hibiscus-mahajad" }], t)).toBeNull();
  });
  it("rend null si le nom manque", () => {
    expect(pickWebImage([{ url: "https://x.example/a.jpg", title: "Maison Crivelli Oud Maracuja", source: "sephora.fr" }], t)).toBeNull();
  });
});
