"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { FragrancePicker, type PickerInitial } from "@/features/shared/fragrance-picker";
import { RatingInput } from "./rating-input";
import { quickAddEntry, type FormState } from "./actions";

/** Enregistrer une découverte en quelques secondes. En balade, le formulaire se réinitialise sans quitter l'écran. */
export function QuickAddForm({ initial = null, walkId, shops = [] }: { initial?: PickerInitial; walkId?: string; shops?: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(quickAddEntry, {});
  // Après chaque ajout en balade, la clé change : sélecteur et curseur repartent à vide
  const round = state.savedAt ?? 0;

  return (
    <form action={action} className="space-y-6">
      {walkId ? <input type="hidden" name="walk_id" value={walkId} /> : null}
      {shops.length ? (
        <select
          name="place"
          defaultValue={shops.at(-1)}
          aria-label="Parfumerie"
          className="h-12 w-full rounded-[22px] border border-border bg-surface px-4 text-base sm:text-sm"
        >
          {shops.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      ) : null}
      <div key={`p${round}`}>
        <FragrancePicker initial={initial} autoFocus={!initial} />
      </div>
      <div key={`r${round}`}>
        <RatingInput name="overall_rating" label="Note globale" size="lg" />
      </div>
      <FormError message={state.error} />
      {state.saved && walkId ? (
        <p key={round} className="animate-rise text-center text-sm text-accent">
          ✓ Ajouté. Parfum suivant ?
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer"}
      </Button>
      {!walkId ? <p className="text-center text-xs text-muted">Critères, photos et impressions se complètent ensuite.</p> : null}
    </form>
  );
}
