"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError, Textarea } from "@/components/ui/field";
import { FragrancePicker, type PickerInitial } from "@/features/shared/fragrance-picker";
import { cn } from "@/lib/utils";
import type { FormState } from "./actions";

export function WishForm({
  action,
  withPicker,
  initialFragrance = null,
  defaults = {},
  submitLabel,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  withPicker: boolean;
  initialFragrance?: PickerInitial;
  defaults?: { indicative_price?: number | null; target_price?: number | null; priority?: number; comment?: string | null };
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="space-y-6">
      {withPicker ? (
        <Field label="Parfum">
          <FragrancePicker initial={initialFragrance} autoFocus={!initialFragrance} />
        </Field>
      ) : null}
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Priorité</legend>
        <div className="grid grid-cols-3 gap-2">
          {[
            [1, "Haute"],
            [2, "Moyenne"],
            [3, "Un jour"],
          ].map(([v, label]) => (
            <label key={v} className="cursor-pointer">
              <input type="radio" name="priority" value={v} defaultChecked={(defaults.priority ?? 2) === v} className="peer sr-only" />
              <span
                className={cn(
                  "flex h-11 items-center justify-center border border-border text-sm transition-colors",
                  "peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
                )}
              >
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Prix indicatif (€)" hint="Prix constaté en boutique">
          <Input name="indicative_price" inputMode="decimal" defaultValue={defaults.indicative_price?.toString() ?? ""} />
        </Field>
        <Field label="Prix souhaité (€)" hint="Ton prix d'achat cible">
          <Input name="target_price" inputMode="decimal" defaultValue={defaults.target_price?.toString() ?? ""} />
        </Field>
      </div>
      <Field label="Commentaire">
        <Textarea name="comment" defaultValue={defaults.comment ?? ""} />
      </Field>
      <FormError message={state.error} />
      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending}>
        {pending ? "Enregistrement…" : submitLabel}
      </Button>
    </form>
  );
}
