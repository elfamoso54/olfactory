"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requestCode, verifyCode, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [emailState, sendEmail, sending] = useActionState<LoginState, FormData>(requestCode, { step: "email" });
  const [codeState, sendCode, verifying] = useActionState<LoginState, FormData>(verifyCode, { step: "code" });

  if (emailState.step === "code") {
    const error = codeState.error;
    return (
      <form action={sendCode} className="space-y-4">
        <input type="hidden" name="email" value={emailState.email} />
        <input type="hidden" name="next" value={next} />
        <p className="text-sm text-muted">
          {emailState.info} Touche le lien reçu. Depuis l&apos;icône de l&apos;écran d&apos;accueil : appui long sur le lien,
          « Copier le lien », puis colle-le ici.
        </p>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Lien (ou code)</span>
          <Input
            name="token"
            autoComplete="one-time-code"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "code-error" : undefined}
          />
        </label>
        {error ? (
          <p id="code-error" role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={verifying}>
          {verifying ? "Vérification…" : "Se connecter"}
        </Button>
      </form>
    );
  }

  return (
    <form action={sendEmail} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Adresse e-mail</span>
        <Input
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={emailState.email}
          required
          aria-invalid={Boolean(emailState.error)}
          aria-describedby={emailState.error ? "email-error" : undefined}
        />
      </label>
      {emailState.error ? (
        <p id="email-error" role="alert" className="text-sm text-danger">
          {emailState.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={sending}>
        {sending ? "Envoi…" : "Recevoir un lien de connexion"}
      </Button>
    </form>
  );
}
