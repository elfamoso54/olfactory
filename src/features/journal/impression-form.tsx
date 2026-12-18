"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { FormError, Select, Textarea } from "@/components/ui/field";
import { MOMENTS } from "./constants";
import type { FormState } from "./actions";

export function ImpressionForm({ action, suggested }: { action: (s: FormState, f: FormData) => Promise<FormState>; suggested: string }) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.saved) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={formAction} className="space-y-3 rounded-[var(--radius-card)] border border-border bg-surface p-4">
      <div className="grid grid-cols-[1fr_6rem] gap-3">
        <Select name="moment" defaultValue={suggested} aria-label="Moment">
          {Object.entries(MOMENTS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
        <input
          name="rating"
          inputMode="decimal"
          placeholder="/10"
          aria-label="Note de ce moment, sur 10"
          className="h-11 rounded-xl border border-border bg-surface px-3 text-center text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
        />
      </div>
      <Textarea name="text" rows={3} placeholder="Ce que tu sens maintenant…" aria-label="Impression" />
      <FormError message={state.error} />
      <Button type="submit" variant="secondary" size="sm" disabled={pending}>
        {pending ? "Ajout…" : "Ajouter l'impression"}
      </Button>
    </form>
  );
}
