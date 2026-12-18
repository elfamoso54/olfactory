"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const WORDS: [number, string][] = [
  [9, "Coup de cœur"],
  [7.5, "Très beau"],
  [6, "Plaisant"],
  [4, "Mitigé"],
  [0, "Pas pour moi"],
];
const word = (v: number) => WORDS.find(([min]) => v >= min)?.[1] ?? "";

/**
 * Note sur 10 au pas de 0,5. Vide par défaut : « non noté » est une vraie valeur,
 * différente de 0. Le champ est envoyé vide tant qu'on n'a pas touché au curseur.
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
  const fill = `${((value ?? 0) / 10) * 100}%`;

  const slider = (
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
      className={cn("range w-full cursor-pointer", value === null && "is-empty")}
      style={{ "--fill": fill } as React.CSSProperties}
    />
  );

  if (size === "lg") {
    return (
      <div className="rounded-[28px] bg-grad-soft px-5 pb-5 pt-6 text-center">
        <span id={`${name}-label`} className="section-title">
          {label}
        </span>
        <input type="hidden" name={name} value={value ?? ""} />
        <div className="mt-3 flex items-baseline justify-center gap-1.5">
          <output htmlFor={name} className={cn("tabular font-serif text-[5rem] leading-none tracking-[-0.04em] transition-colors", value === null ? "text-decorative" : "text-gradient")}>
            {shown}
          </output>
          <span className="font-serif text-xl text-muted">/10</span>
        </div>
        <p className="mt-1 h-5 text-[15px] font-medium text-muted">{value === null ? "Glisse pour noter" : word(value)}</p>
        <div className="mt-3">{slider}</div>
        <div className="mt-1 flex justify-between text-[10px] text-decorative">
          <span>0</span>
          <span>5</span>
          <span>10</span>
        </div>
        {value !== null ? (
          <button type="button" onClick={() => setValue(null)} className="mt-2 inline-flex items-center gap-1 text-xs text-muted hover:text-foreground">
            <X className="size-3" /> Effacer la note
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 sm:grid-cols-[9rem_1fr_3.5rem]">
      <span id={`${name}-label`} className="text-sm">
        {label}
      </span>
      <span className="flex items-center justify-end gap-1 sm:order-last">
        <output htmlFor={name} className={cn("tabular font-serif text-xl", value === null ? "text-decorative" : "text-foreground")}>
          {shown}
        </output>
        {value !== null ? (
          <button type="button" onClick={() => setValue(null)} className="p-1 text-decorative hover:text-foreground" aria-label={`Effacer : ${label}`}>
            <X className="size-3" />
          </button>
        ) : null}
      </span>
      <input type="hidden" name={name} value={value ?? ""} />
      <div className="col-span-2 sm:col-span-1">{slider}</div>
    </div>
  );
}
