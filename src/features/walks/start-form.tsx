"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FormError, Textarea } from "@/components/ui/field";
import { startWalk, type FormState } from "./actions";

export function StartWalkForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(startWalk, {});
  const month = new Date(`${today}T12:00:00`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return (
    <form action={action} className="space-y-5">
      <Field label="Nom de la balade">
        <Input name="name" required autoFocus placeholder={`Découverte parfumeries Paris - ${month}`} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Date">
          <Input type="date" name="walked_on" defaultValue={today} />
        </Field>
        <Field label="Ville">
          <Input name="city" />
        </Field>
      </div>
      <Field label="Parfumeries prévues" hint="Une par ligne. Tu pourras en ajouter pendant la balade.">
        <Textarea name="shops" rows={3} />
      </Field>
      <FormError message={state.error} />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Création…" : "Démarrer la balade"}
      </Button>
    </form>
  );
}
