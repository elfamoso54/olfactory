"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Note sur 10 au pas de 0,5. Vide par défaut : « non noté » est une vraie valeur,
 * différente de 0. Le nom du champ est envoyé vide tant qu'on n'a pas touché au curseur.
 */
export function RatingInput({
  name,
  label,
  defaultValue = null,
  size = "md",
}: {
  name: string;
  label: string;
  defaultValue?: number | null;
  size?: "md" | "lg";
}) {
  const [value, setValue] = useState<number | null>(defaultValue);
  const shown = value === null ? "—" : value.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

  return (
    <div className={cn(size === "lg" ? "rounded-[var(--radius-card)] border border-border bg-surface p-5" : "")}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span id={`${name}-label`} className={size === "lg" ? "text-sm font-medium" : "text-sm"}>
          {label}
        </span>
        <span className="flex items-baseline gap-2">
          <output htmlFor={name} className={cn("tabular font-serif font-semibold", size === "lg" ? "text-5xl" : "text-xl", value === null && "text-decorative")}>
            {shown}
            {value !== null && size === "lg" ? <span className="text-lg text-muted"> /10</span> : null}
          </output>
          {value !== null ? (
            <button type="button" onClick={() => setValue(null)} className="rounded-full p-1 text-muted hover:text-foreground" aria-label={`Effacer : ${label}`}>
              <X className="size-3.5" />
            </button>
          ) : null}
        </span>
      </div>
      <input type="hidden" name={name} value={value ?? ""} />
      <input
        id={name}
        type="range"
        min={0}
        max={10}
        step={0.5}
        value={value ?? 5}
        aria-labelledby={`${name}-label`}
        aria-valuetext={value === null ? "non noté" : `${shown} sur 10`}
        onChange={(e) => setValue(Number(e.target.value))}
        onPointerDown={() => value === null && setValue(5)}
        className={cn("w-full accent-[var(--accent)]", value === null && "opacity-40", size === "lg" ? "h-8" : "h-6")}
      />
    </div>
  );
}
