"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError, Select, Textarea } from "@/components/ui/field";
import { RatingInput } from "./rating-input";
import { CRITERIA, CRITERIA_KEYS, MEDIUMS, OCCASIONS, SEASONS } from "./constants";
import type { FormState } from "./actions";
import type { JournalEntry } from "./queries";

export function EntryForm({ entry, action, knownTags }: { entry: JournalEntry; action: (s: FormState, f: FormData) => Promise<FormState>; knownTags: string[] }) {
  const [state, formAction, pending] = useActionState(action, {});
  const filled = CRITERIA_KEYS.filter((k) => entry.ratings[k] !== undefined).length;

  return (
    <form action={formAction} className="space-y-8">
      <RatingInput name="overall_rating" label="Note globale" size="lg" defaultValue={entry.overall_rating} />

      <details className="group rounded-[var(--radius-card)] border border-border bg-surface" open={filled > 0}>
        <summary className="flex cursor-pointer list-none items-center justify-between p-5 text-sm font-medium">
          Critères détaillés
          <span className="text-xs font-normal text-muted">{filled ? `${filled} / 9 renseignés` : "facultatifs"}</span>
        </summary>
        <div className="space-y-5 px-5 pb-5">
          <p className="text-xs text-muted">Chaque critère est indépendant et la note globale n&apos;en est pas la moyenne.</p>
          {CRITERIA_KEYS.map((k) => (
            <RatingInput key={k} name={`c_${k}`} label={CRITERIA[k]} defaultValue={entry.ratings[k] ?? null} />
          ))}
        </div>
      </details>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Date du test">
          <Input type="date" name="tested_on" defaultValue={entry.tested_on} />
        </Field>
        <Field label="Prix constaté (€)">
          <Input name="observed_price" inputMode="decimal" defaultValue={entry.observed_price?.toString() ?? ""} />
        </Field>
        <Field label="Lieu de découverte" className="col-span-2">
          <Input name="place" defaultValue={entry.place ?? ""} placeholder="Boutique, ville…" />
        </Field>
        <Field label="Test">
          <Select name="medium" defaultValue={entry.medium ?? ""}>
            <option value="">—</option>
            {Object.entries(MEDIUMS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Saison">
          <Select name="season" defaultValue={entry.season ?? ""}>
            <option value="">—</option>
            {Object.entries(SEASONS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Occasion" className="col-span-2">
          <Input name="occasion" list="occasions" defaultValue={entry.occasion ?? ""} />
          <datalist id="occasions">
            {OCCASIONS.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        </Field>
      </div>

      <Field label="Tags" hint={knownTags.length ? `Séparés par des virgules. Déjà utilisés : ${knownTags.slice(0, 8).join(", ")}` : "Séparés par des virgules"}>
        <Input name="tags" defaultValue={entry.tags.join(", ")} />
      </Field>

      <Field label="Commentaire personnel">
        <Textarea name="comment" rows={5} defaultValue={entry.comment ?? ""} />
      </Field>

      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="to_revisit" defaultChecked={entry.to_revisit} className="size-4 accent-[var(--accent)]" />
        À retrouver / retester plus tard
      </label>

      <FormError message={state.error} />
      <div className="flex items-center gap-4">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {state.saved && !pending ? <span role="status" className="text-sm text-muted">Enregistré</span> : null}
      </div>
    </form>
  );
}
