"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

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

  const supabase = await createClient();
  const next = safeNext(String(form.get("next") ?? "/"));
  const origin = await requestOrigin();
  const emailRedirectTo = origin ? `${origin}/auth/confirm?next=${encodeURIComponent(next)}` : undefined;
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo } });
  if (error) {
    const msg = error.status === 429 ? "Trop de demandes. Patiente une minute avant de réessayer." : "Envoi impossible pour le moment.";
    return { step: "email", email, error: msg };
  }
  return { step: "code", email, info: `E-mail envoyé à ${email}.` };
}

export async function verifyCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "");
  const token = String(form.get("token") ?? "").replace(/\s/g, "");
  if (!/^\d{6,10}$/.test(token)) return { step: "code", email, error: "Le code contient uniquement des chiffres." };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { step: "code", email, error: "Code incorrect ou expiré." };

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
