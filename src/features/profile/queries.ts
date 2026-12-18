import "server-only";
import { createClient } from "@/lib/supabase/server";
import { computeDna, recommend, type Composition, type Signal } from "./dna";

type Layer = Composition["notes"][number]["layer"];

export interface CatalogCard {
  id: string;
  slug: string;
  name: string;
  brand: string;
  family: string | null;
  year: number | null;
  imageUrl: string | null;
}

type RawFragrance = {
  id: string; slug: string; name: string; family: string | null; year: number | null; image_url: string | null;
  brand: { name: string } | null;
  fragrance_notes: { layer: Layer; note: { name: string } | null }[];
  fragrance_accords: { strength: number | null; accord: { name: string } | null }[];
};

/** Catalogue local (fiches déjà consultées) avec notes et accords. */
async function loadCatalog() {
  const supabase = await createClient();
  const { data } = await supabase
    .schema("catalog")
    .from("fragrances")
    .select("id, slug, name, family, year, image_url, brand:brands(name), fragrance_notes(layer, note:notes(name)), fragrance_accords(strength, accord:accords(name))")
    .limit(1000);
  const rows = (data ?? []) as unknown as RawFragrance[];
  const cards = new Map<string, CatalogCard>();
  const compositions: Composition[] = [];
  for (const r of rows) {
    cards.set(r.id, { id: r.id, slug: r.slug, name: r.name, brand: r.brand?.name ?? "", family: r.family, year: r.year, imageUrl: r.image_url });
    compositions.push({
      id: r.id,
      notes: r.fragrance_notes.filter((n) => n.note).map((n) => ({ name: n.note!.name, layer: n.layer })),
      accords: r.fragrance_accords.filter((a) => a.accord).map((a) => ({ name: a.accord!.name, strength: a.strength })),
    });
  }
  return { cards, compositions };
}

export interface JournalLite {
  fragrance_id: string | null;
  manual_fragrance_id: string | null;
  overall_rating: number | null;
  tested_on: string;
  season: string | null;
  walk_id: string | null;
}

/** Tout ce que la page Profil et la Découverte personnalisée utilisent. */
export async function loadTaste() {
  const supabase = await createClient();
  const db = supabase.schema("user_data");
  const [col, wish, jr, catalog] = await Promise.all([
    db.from("collection_items").select("fragrance_id, status, purchased_on, created_at"),
    db.from("wishlist_items").select("fragrance_id, purchased_at"),
    db.from("journal_entries").select("fragrance_id, manual_fragrance_id, overall_rating, tested_on, season, walk_id"),
    loadCatalog(),
  ]);

  const journal: JournalLite[] = (jr.data ?? []).map((r) => ({ ...r, overall_rating: r.overall_rating === null ? null : Number(r.overall_rating) }));
  const signals: Signal[] = [];
  for (const c of col.data ?? []) if (c.fragrance_id) signals.push({ fragranceId: c.fragrance_id, kind: c.status === "owned" ? "owned" : "past" });
  for (const w of wish.data ?? []) if (w.fragrance_id && !w.purchased_at) signals.push({ fragranceId: w.fragrance_id, kind: "wish" });
  for (const j of journal) if (j.fragrance_id) signals.push({ fragranceId: j.fragrance_id, kind: "tested", rating: j.overall_rating });

  const dna = computeDna(signals, catalog.compositions);
  const recs = recommend(signals, catalog.compositions, catalog.compositions, 8)
    .map((r) => ({ ...r, card: catalog.cards.get(r.id)! }))
    .filter((r) => r.card);

  return { dna, recs, journal, cards: catalog.cards, collection: col.data ?? [] };
}
