"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError, Select, Textarea } from "@/components/ui/field";
import { FragrancePicker, type PickerInitial } from "@/features/shared/fragrance-picker";
import type { FormState } from "./actions";

export interface CollectionDefaults {
  size_ml?: number | null;
  concentration?: string | null;
  purchased_on?: string | null;
  price?: number | null;
  shop?: string | null;
  remaining_pct?: number | null;
  comment?: string | null;
  status?: string;
}

export function CollectionForm({
  action,
  defaults = {},
  withPicker,
  initialFragrance = null,
  fromWishlist,
  submitLabel,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  defaults?: CollectionDefaults;
  withPicker: boolean;
  initialFragrance?: PickerInitial;
  fromWishlist?: string;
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
      {fromWishlist ? <input type="hidden" name="from_wishlist" value={fromWishlist} /> : null}

      <div className="grid grid-cols-2 gap-4">
        <Field label="Format (ml)">
          <Select name="size_ml" defaultValue={defaults.size_ml?.toString() ?? ""}>
            <option value="">—</option>
            {[2, 5, 8, 10, 15, 30, 50, 75, 80, 90, 100, 125, 150, 200].map((v) => (
              <option key={v} value={v}>
                {v} ml
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Concentration">
          <Select name="concentration" defaultValue={defaults.concentration ?? ""}>
            <option value="">—</option>
            {["Extrait", "Parfum", "EDP", "EDT", "Cologne", "Eau Fraîche"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </Select>
        </Field>
        <Field label="Date d'achat">
          <Input type="date" name="purchased_on" defaultValue={defaults.purchased_on ?? ""} />
        </Field>
        <Field label="Prix (€)">
          <Input name="price" inputMode="decimal" placeholder="0" defaultValue={defaults.price?.toString() ?? ""} />
        </Field>
        <Field label="Boutique ou vendeur" className="col-span-2">
          <Input name="shop" defaultValue={defaults.shop ?? ""} />
        </Field>
        <Field label="Quantité restante (%)">
          <Input type="number" name="remaining_pct" min={0} max={100} step={5} defaultValue={defaults.remaining_pct ?? 100} />
        </Field>
        <Field label="Statut">
          <Select name="status" defaultValue={defaults.status ?? "owned"}>
            <option value="owned">Possédé</option>
            <option value="finished">Terminé</option>
            <option value="sold">Revendu</option>
          </Select>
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
