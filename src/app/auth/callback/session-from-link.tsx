"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/env";

function readLink() {
  if (typeof window === "undefined") return null;
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const nextParam = new URLSearchParams(window.location.search).get("next") ?? "/";
  return {
    next: nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/",
    access_token: hash.get("access_token"),
    refresh_token: hash.get("refresh_token"),
    error: hash.get("error_description"),
  };
}

/** Le lien de l'e-mail revient ici avec la session dans le fragment (#access_token=…). */
export function SessionFromLink() {
  const [link] = useState(readLink);
  const [failed, setFailed] = useState(false);
  const incomplete = link !== null && (!link.access_token || !link.refresh_token);

  useEffect(() => {
    if (!link?.access_token || !link.refresh_token) return;
    const supabase = createBrowserClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    supabase.auth
      .setSession({ access_token: link.access_token, refresh_token: link.refresh_token })
      .then(({ error }) => (error ? setFailed(true) : window.location.replace(link.next)));
  }, [link]);

  if (!incomplete && !failed) return <p className="mt-8 text-sm text-muted">Connexion…</p>;
  return (
    <div className="mt-8 space-y-3">
      <p role="alert" className="text-sm text-danger">
        {failed ? "Lien expiré ou déjà utilisé." : (link?.error ?? "Lien incomplet.")} Demande un nouveau lien.
      </p>
      <a href="/login" className="text-sm underline">
        Retour à la connexion
      </a>
    </div>
  );
}
