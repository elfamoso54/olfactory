import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/env";

/** Adresse du propriétaire : la première de ALLOWED_EMAILS. */
export function ownerEmail(): string | null {
  const first = (process.env.ALLOWED_EMAILS ?? "").split(",")[0]?.trim().toLowerCase();
  return first || null;
}

/**
 * Accès public : ouvre une session au nom du propriétaire, sans e-mail.
 * Un lien à usage unique est généré côté serveur (clé secrète) puis vérifié aussitôt.
 */
export async function signInAsOwner(client: SupabaseClient): Promise<boolean> {
  const email = ownerEmail();
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!email || !SUPABASE_URL || !key) return false;

  const admin = createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
  let link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (link.error) {
    await admin.auth.admin.createUser({ email, email_confirm: true });
    link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  }
  const tokenHash = link.data?.properties?.hashed_token;
  if (!tokenHash) return false;

  const { error } = await client.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
  return !error;
}
