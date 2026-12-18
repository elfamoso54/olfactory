import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/env";

/**
 * Client « service » : contourne la RLS. Réservé à l'écriture du catalogue partagé
 * (schéma `catalog`). Ne jamais l'utiliser pour les données personnelles.
 */
export function createCatalogAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) return null;
  return createClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "catalog" },
  });
}
