"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, PenLine, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { BottleImage } from "@/features/discover/bottle-image";
import { cn } from "@/lib/utils";

type Hit = { key: string; label: string; brand: string; meta: string; kind: "catalog" | "manual_ref" | "remote"; id?: string; provider?: string; externalId?: string; imageUrl?: string | null };
export type PickerInitial = { id: string; name: string; brand: string; manual?: boolean; imageUrl?: string | null } | null;

/**
 * Choix d'un parfum en trois façons : catalogue local, sources externes, saisie manuelle.
 * Écrit des champs cachés `pick_*` / `manual_*` lus par resolveFragrance côté serveur.
 */
export function FragrancePicker({ initial = null, autoFocus = false }: { initial?: PickerInitial; autoFocus?: boolean }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [errors, setErrors] = useState<string[]>([]);
  const [picked, setPicked] = useState<Hit | null>(
    initial ? { key: initial.id, label: initial.name, brand: initial.brand, meta: "", kind: initial.manual ? "manual_ref" : "catalog", id: initial.id, imageUrl: initial.imageUrl ?? null } : null,
  );
  const [manual, setManual] = useState(false);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    if (picked || manual || query.trim().length < 2) return;
    const t = setTimeout(async () => {
      controller.current?.abort();
      controller.current = new AbortController();
      setStatus("loading");
      try {
        const res = await fetch(`/api/catalog/search?q=${encodeURIComponent(query)}`, { signal: controller.current.signal });
        if (!res.ok) throw new Error();
        const data = (await res.json()) as {
          local: { id: string; name: string; brand: string; year: number | null; family: string | null; imageUrl: string | null }[];
          remote: { provider: string; externalId: string; name: string; brand: string; year: number | null; family: string | null }[];
          errors: string[];
        };
        setHits([
          ...data.local.map((h) => ({ key: `c:${h.id}`, label: h.name, brand: h.brand, meta: [h.family, h.year].filter(Boolean).join(" · "), kind: "catalog" as const, id: h.id, imageUrl: h.imageUrl })),
          ...data.remote.map((h) => ({
            key: `r:${h.provider}:${h.externalId}`,
            label: h.name,
            brand: h.brand,
            meta: [h.family, h.year].filter(Boolean).join(" · "),
            kind: "remote" as const,
            provider: h.provider,
            externalId: h.externalId,
          })),
        ]);
        setErrors(data.errors);
        setStatus("idle");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setStatus("error");
      }
    }, 300);
    return () => clearTimeout(t);
  }, [query, picked, manual]);

  if (picked) {
    return (
      <div className="animate-rise flex items-center gap-4 rounded-[22px] bg-surface-muted p-3 pr-2">
        <HiddenPick hit={picked} />
        <BottleImage src={picked.imageUrl ?? null} alt={picked.label} name={picked.label} brand={picked.brand} label="mono" sizes="80px" className="w-20 shrink-0 bg-surface" />
        <div className="min-w-0 flex-1">
          <p className="eyebrow truncate text-accent">{picked.brand}</p>
          <p className="mt-1 font-serif text-2xl leading-tight">{picked.label}</p>
          {picked.meta ? <p className="mt-1 text-xs text-muted">{picked.meta}</p> : null}
        </div>
        <button type="button" onClick={() => setPicked(null)} className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground" aria-label="Changer de parfum">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  if (manual) {
    return (
      <fieldset className="space-y-3 rounded-[22px] bg-surface-muted p-4">
        <legend className="sr-only">Saisie manuelle</legend>
        <p className="font-serif text-xl">Saisie manuelle</p>
        <input type="hidden" name="pick_kind" value="manual" />
        <Input name="manual_name" placeholder="Nom du parfum" required autoFocus defaultValue={query} />
        <Input name="manual_brand" placeholder="Marque" required />
        <div className="grid grid-cols-2 gap-3">
          <Input name="manual_concentration" placeholder="Concentration" />
          <Input name="manual_year" placeholder="Année" inputMode="numeric" />
        </div>
        <p className="text-xs text-muted">Visible par toi seul. Aucune pyramide n&apos;est ajoutée.</p>
        <button type="button" onClick={() => setManual(false)} className="text-sm text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
          Revenir à la recherche
        </button>
      </fieldset>
    );
  }

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-muted" strokeWidth={1.5} aria-hidden />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus={autoFocus}
          placeholder="Nom du parfum ou marque…"
          aria-label="Rechercher le parfum"
          enterKeyHint="search"
          className="h-14 rounded-full pl-13 text-base"
        />
        {status === "loading" ? <Loader2 className="absolute right-4 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted" aria-label="Recherche…" /> : null}
      </div>
      {status === "error" ? <p className="mt-3 text-sm text-danger">Recherche indisponible. Réessaie ou saisis le parfum à la main.</p> : null}
      {errors.length ? <p className="mt-3 text-xs text-muted">{errors.join(" · ")}</p> : null}
      {hits.length > 0 && query.trim().length >= 2 ? (
        <ul className="animate-rise mt-3 max-h-[22rem] divide-y divide-border overflow-y-auto rounded-[22px] border border-border bg-surface shadow-soft" role="listbox" aria-label="Résultats">
          {hits.map((h) => (
            <li key={h.key} role="option" aria-selected={false}>
              <button type="button" onClick={() => setPicked(h)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-surface-muted">
                <BottleImage src={h.imageUrl ?? null} alt="" name={h.label} brand={h.brand} label="mono" sizes="48px" className="w-12 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="eyebrow block truncate text-muted">{h.brand}</span>
                  <span className="block truncate font-serif text-[17px]">{h.label}</span>
                  {h.meta ? <span className="block text-xs text-muted">{h.meta}</span> : null}
                </span>
                {h.kind === "catalog" ? <Check className="size-4 shrink-0 text-decorative" aria-label="Déjà dans ton catalogue" /> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        onClick={() => setManual(true)}
        className={cn("mt-3 inline-flex items-center gap-1.5 text-sm text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground")}
      >
        <PenLine className="size-4" aria-hidden /> Parfum introuvable ? Le saisir à la main
      </button>
    </div>
  );
}

function HiddenPick({ hit }: { hit: Hit }) {
  if (hit.kind !== "remote") {
    return (
      <>
        <input type="hidden" name="pick_kind" value={hit.kind} />
        <input type="hidden" name="pick_id" value={hit.id} />
      </>
    );
  }
  return (
    <>
      <input type="hidden" name="pick_kind" value="remote" />
      <input type="hidden" name="pick_provider" value={hit.provider} />
      <input type="hidden" name="pick_external_id" value={hit.externalId} />
    </>
  );
}
