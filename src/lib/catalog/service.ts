import "server-only";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createCatalogAdminClient } from "@/lib/supabase/admin.server";
import { activeProviders, getProvider } from "./providers";
import { dedupeKey, normalize, slugify } from "./normalize";
import { mergeFragrance, shouldReplaceNotes, type StoredFragrance } from "./merge";
import { ProviderError, type Confidence, type NoteLayer, type ProviderSimilar, type SearchHit } from "./types";

const SEARCH_TTL_MS = 24 * 3600 * 1000;
const REFRESH_AFTER_MS = 30 * 24 * 3600 * 1000;

export interface LocalHit {
  id: string;
  slug: string;
  name: string;
  brand: string;
  year: number | null;
  family: string | null;
  imageUrl: string | null;
}

export interface SearchResult {
  local: LocalHit[];
  remote: SearchHit[];
  errors: string[];
}

/** Recherche : d'abord notre catalogue local, puis les fournisseurs (avec cache 24 h). */
export async function searchCatalog(query: string): Promise<SearchResult> {
  const q = normalize(query);
  if (q.length < 2) return { local: [], remote: [], errors: [] };

  const supabase = await createClient();
  // Chaque mot doit apparaître (dans la marque ou le nom), dans n'importe quel ordre
  let localQuery = supabase
    .schema("catalog")
    .from("fragrances")
    .select("id, slug, name, year, family, image_url, brand:brands!inner(name)");
  for (const word of q.split(" ").slice(0, 6)) localQuery = localQuery.ilike("search_text", `%${word}%`);
  const { data: localRows } = await localQuery.limit(20);

  const local: LocalHit[] = (localRows ?? []).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    brand: (r.brand as unknown as { name: string }).name,
    year: r.year,
    family: r.family,
    imageUrl: r.image_url,
  }));
  const seen = new Set(local.map((h) => dedupeKey(h.brand, h.name, null)));

  const errors: string[] = [];
  const remote: SearchHit[] = [];
  const admin = createCatalogAdminClient();

  for (const provider of activeProviders()) {
    let hits: SearchHit[] | null = null;
    const { data: cached } = await supabase
      .schema("catalog")
      .from("search_cache")
      .select("results, fetched_at")
      .eq("provider", provider.id)
      .eq("query_norm", q)
      .maybeSingle();
    if (cached && Date.now() - new Date(cached.fetched_at).getTime() < SEARCH_TTL_MS) {
      hits = cached.results as SearchHit[];
    } else {
      try {
        hits = await provider.search(query);
        await admin
          ?.from("search_cache")
          .upsert({ provider: provider.id, query_norm: q, results: hits, fetched_at: new Date().toISOString() });
      } catch (e) {
        errors.push(e instanceof ProviderError ? e.message : `${provider.label} : erreur inattendue`);
        hits = (cached?.results as SearchHit[] | undefined) ?? null; // copie périmée plutôt que rien
      }
    }
    for (const h of hits ?? []) {
      const k = dedupeKey(h.brand, h.name, null);
      if (seen.has(k)) continue;
      seen.add(k);
      remote.push(h);
    }
  }
  return { local, remote: remote.slice(0, 30), errors };
}

export class ImportError extends Error {}

/**
 * Importe (ou rafraîchit) une fiche fournisseur dans notre catalogue et renvoie son slug Olfactory.
 * Gère le cache (30 jours), le dédoublonnage et la fusion entre sources.
 */
export async function importFragrance(providerId: string, externalId: string): Promise<{ id: string; slug: string }> {
  const admin = createCatalogAdminClient();
  if (!admin) throw new ImportError("Le serveur n'a pas la clé SUPABASE_SECRET_KEY.");
  const provider = getProvider(providerId);
  if (!provider) throw new ImportError("Source inconnue ou non configurée.");

  // Déjà connu et récent : rien à faire
  const { data: ref } = await admin
    .from("provider_refs")
    .select("synced_at, fragrance:fragrances(id, slug)")
    .eq("provider", provider.id)
    .eq("external_id", externalId)
    .maybeSingle();
  const known = (ref?.fragrance as unknown as { id: string; slug: string } | null) ?? null;
  if (known && Date.now() - new Date(ref!.synced_at).getTime() < REFRESH_AFTER_MS) return known;

  let pf;
  try {
    pf = await provider.getFragrance(externalId);
  } catch (e) {
    if (known) return known; // source indisponible : on garde la copie locale
    throw new ImportError(e instanceof Error ? e.message : "Source indisponible.");
  }
  if (!pf) {
    if (known) return known;
    throw new ImportError("Ce parfum est introuvable chez la source.");
  }

  const brandId = await upsertNamed(admin, "brands", [pf.brand]).then((m) => m.get(normalize(pf.brand))!);
  const key = dedupeKey(pf.brand, pf.name, pf.concentration);

  const { data: existing } = await admin
    .from("fragrances")
    .select("id, slug, name, year, concentration, gender, family, subfamily, description, image_url, data_confidence")
    .eq("dedupe_key", key)
    .maybeSingle();

  const merged = mergeFragrance(existing as StoredFragrance | null, pf);
  let fragranceId: string;
  let slug: string;

  if (existing) {
    fragranceId = existing.id;
    slug = existing.slug;
    await admin
      .from("fragrances")
      .update({ ...merged, search_text: normalize(`${pf.brand} ${merged.name}`), fetched_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", fragranceId)
      .throwOnError();
  } else {
    slug = await uniqueSlug(admin, slugify(pf.brand, pf.name, pf.concentration ?? ""));
    const { data: inserted } = await admin
      .from("fragrances")
      .insert({ ...merged, slug, brand_id: brandId, dedupe_key: key, search_text: normalize(`${pf.brand} ${merged.name}`) })
      .select("id")
      .single()
      .throwOnError();
    fragranceId = inserted.id;
  }

  // Pyramide : remplacée seulement si la source entrante est au moins aussi pertinente
  const { count } = await admin
    .from("fragrance_notes")
    .select("*", { count: "exact", head: true })
    .eq("fragrance_id", fragranceId);
  const existingConfidence = (existing?.data_confidence as Confidence | undefined) ?? null;
  if (shouldReplaceNotes(count ?? 0, existingConfidence, pf)) {
    const layers = Object.keys(pf.notes) as NoteLayer[];
    const ids = await upsertNamed(admin, "notes", layers.flatMap((l) => pf.notes[l]));
    await admin.from("fragrance_notes").delete().eq("fragrance_id", fragranceId).throwOnError();
    const rows = layers.flatMap((layer) =>
      pf.notes[layer].map((n, position) => ({ fragrance_id: fragranceId, note_id: ids.get(normalize(n))!, layer, position })),
    );
    const unique = dedupeRows(rows, (r) => `${r.note_id}|${r.layer}`);
    if (unique.length) await admin.from("fragrance_notes").insert(unique).throwOnError();
  }

  if (pf.accords.length) {
    const ids = await upsertNamed(admin, "accords", pf.accords.map((a) => a.name));
    await admin.from("fragrance_accords").delete().eq("fragrance_id", fragranceId).throwOnError();
    const rows = dedupeRows(
      pf.accords.map((a) => ({ fragrance_id: fragranceId, accord_id: ids.get(normalize(a.name))!, strength: a.strength })),
      (r) => r.accord_id,
    );
    await admin.from("fragrance_accords").insert(rows).throwOnError();
  }

  if (pf.perfumers.length) {
    const ids = await upsertNamed(admin, "perfumers", pf.perfumers);
    const rows = dedupeRows(
      pf.perfumers.map((p) => ({ fragrance_id: fragranceId, perfumer_id: ids.get(normalize(p))! })),
      (r) => r.perfumer_id,
    );
    await admin.from("fragrance_perfumers").upsert(rows, { ignoreDuplicates: true }).throwOnError();
  }

  await admin
    .from("provider_refs")
    .upsert({
      provider: pf.provider,
      external_id: pf.externalId,
      fragrance_id: fragranceId,
      raw: pf.raw as object,
      synced_at: new Date().toISOString(),
    })
    .throwOnError();

  // La photo du flacon est cherchée juste après, sans faire attendre l'ouverture de la fiche
  after(() => import("./bottle-image.server").then((m) => m.backfillImages([fragranceId], 1)).catch(() => undefined));
  return { id: fragranceId, slug };
}

/** Parfums proches selon les sources, avec la raison donnée par la source. */
export async function getSimilarFromProviders(refs: { provider: string; external_id: string }[]) {
  const out: (ProviderSimilar & { provider: string })[] = [];
  for (const ref of refs) {
    const p = getProvider(ref.provider);
    if (!p?.getSimilar) continue;
    try {
      const list = await p.getSimilar(ref.external_id);
      out.push(...list.map((s) => ({ ...s, provider: p.id })));
    } catch {
      // Non bloquant : la fiche reste affichée sans similaires.
    }
  }
  return out.slice(0, 8);
}

/* ---------- utilitaires ---------- */

type Admin = NonNullable<ReturnType<typeof createCatalogAdminClient>>;

async function upsertNamed(admin: Admin, table: "brands" | "notes" | "accords" | "perfumers", values: string[]) {
  const byNorm = new Map<string, string>();
  for (const v of values) if (normalize(v)) byNorm.set(normalize(v), v.trim());
  if (!byNorm.size) return new Map<string, string>();
  const { data } = await admin
    .from(table)
    .upsert(
      [...byNorm.entries()].map(([name_norm, name]) => ({ name, name_norm })),
      { onConflict: "name_norm", ignoreDuplicates: false },
    )
    .select("id, name_norm")
    .throwOnError();
  return new Map((data ?? []).map((r: { id: string; name_norm: string }) => [r.name_norm, r.id]));
}

async function uniqueSlug(admin: Admin, base: string) {
  let slug = base || "parfum";
  for (let i = 2; i < 50; i++) {
    const { data } = await admin.from("fragrances").select("id").eq("slug", slug).maybeSingle();
    if (!data) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

function dedupeRows<T>(rows: T[], key: (r: T) => string): T[] {
  const m = new Map<string, T>();
  for (const r of rows) if (!m.has(key(r))) m.set(key(r), r);
  return [...m.values()];
}
