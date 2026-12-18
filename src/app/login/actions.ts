"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient as createJsClient, type EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/env";

export type LoginState = { step: "email" | "code"; email?: string; error?: string; info?: string };

const emailSchema = z.email("Adresse e-mail invalide.");

/** Liste blanche : application privée, seules ces adresses peuvent se connecter. */
function isAllowed(email: string) {
  const allowed = (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.length === 0 || allowed.includes(email.toLowerCase());
}

export async function requestCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(String(form.get("email") ?? "").trim());
  if (!parsed.success) return { step: "email", error: parsed.error.issues[0].message };
  const email = parsed.data;
  if (!isAllowed(email)) return { step: "email", error: "Cette adresse n'a pas accès à Olfactory." };

  // Flux « implicite » : le lien reçu marche dans n'importe quel navigateur
  // (navigateur intégré de Gmail, Safari…), sans dépendre d'un cookie posé ici.
  const supabase = createJsClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const next = safeNext(String(form.get("next") ?? "/"));
  const origin = await requestOrigin();
  const emailRedirectTo = origin ? `${origin}/auth/callback?next=${encodeURIComponent(next)}` : undefined;
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo } });
  if (error) {
    const msg = error.status === 429 ? "Trop de demandes. Patiente une minute avant de réessayer." : "Envoi impossible pour le moment.";
    return { step: "email", email, error: msg };
  }
  return { step: "code", email, info: `E-mail envoyé à ${email}.` };
}

export async function verifyCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "");
  const input = String(form.get("token") ?? "").trim();
  const supabase = await createClient();

  const link = parseLink(input);
  if (link) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type });
    if (error) return { step: "code", email, error: "Lien expiré ou déjà utilisé. Demande-en un nouveau." };
  } else {
    const token = input.replace(/\s/g, "");
    if (!/^\d{6,10}$/.test(token)) return { step: "code", email, error: "Colle le lien complet reçu par e-mail." };
    const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    if (error) return { step: "code", email, error: "Code incorrect ou expiré." };
  }

  redirect(safeNext(String(form.get("next") ?? "/")));
}

function safeNext(next: string) {
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

async function requestOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return null;
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Lien de l'e-mail Supabase : …/auth/v1/verify?token=…&type=magiclink|signup&redirect_to=… */
function parseLink(input: string): { tokenHash: string; type: EmailOtpType } | null {
  if (!input.includes("token=")) return null;
  try {
    const url = new URL(input);
    const tokenHash = url.searchParams.get("token");
    const type = url.searchParams.get("type");
    const allowed: EmailOtpType[] = ["magiclink", "signup", "email", "invite"];
    if (!tokenHash || !type || !allowed.includes(type as EmailOtpType)) return null;
    return { tokenHash, type: type as EmailOtpType };
  } catch {
    return null;
  }
}
