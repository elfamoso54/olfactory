import "server-only";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { importFragrance } from "@/lib/catalog/service";
import { toYear } from "@/lib/catalog/normalize";

/**
 * Transforme le choix du sélecteur (fiche locale, résultat d'une source ou saisie manuelle)
 * en référence stockable : fragrance_id OU manual_fragrance_id.
 */
const pickSchema = z.discriminatedUnion("pick_kind", [
  z.object({ pick_kind: z.literal("catalog"), pick_id: z.uuid() }),
  z.object({ pick_kind: z.literal("manual_ref"), pick_id: z.uuid() }),
  z.object({ pick_kind: z.literal("remote"), pick_provider: z.string().min(1), pick_external_id: z.string().min(1) }),
  z.object({
    pick_kind: z.literal("manual"),
    manual_name: z.string().trim().min(1, "Nom du parfum requis.").max(200),
    manual_brand: z.string().trim().min(1, "Marque requise.").max(200),
    manual_concentration: z.string().trim().max(40).optional(),
    manual_year: z.string().optional(),
  }),
]);

export type ResolvedFragrance = { fragrance_id: string | null; manual_fragrance_id: string | null };

export async function resolveFragrance(supabase: SupabaseClient, form: FormData): Promise<ResolvedFragrance> {
  const parsed = pickSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const issue = parsed.error.issues.find((i) => i.path[0]?.toString().startsWith("manual_"));
    throw new Error(issue?.message ?? "Choisis d'abord un parfum.");
  }
  const p = parsed.data;
  if (p.pick_kind === "catalog") return { fragrance_id: p.pick_id, manual_fragrance_id: null };
  if (p.pick_kind === "manual_ref") return { fragrance_id: null, manual_fragrance_id: p.pick_id }; // RLS : seulement les siens
  if (p.pick_kind === "remote") {
    const { id } = await importFragrance(p.pick_provider, p.pick_external_id);
    return { fragrance_id: id, manual_fragrance_id: null };
  }
  const { data, error } = await supabase
    .schema("user_data")
    .from("manual_fragrances")
    .insert({
      name: p.manual_name,
      brand: p.manual_brand,
      concentration: p.manual_concentration || null,
      year: toYear(p.manual_year),
    })
    .select("id")
    .single();
  if (error || !data) throw new Error("Enregistrement du parfum manuel impossible.");
  return { fragrance_id: null, manual_fragrance_id: data.id };
}
