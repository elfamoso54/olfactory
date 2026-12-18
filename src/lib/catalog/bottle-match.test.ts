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
