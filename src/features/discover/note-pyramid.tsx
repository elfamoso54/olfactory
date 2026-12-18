import { DataMissing } from "@/components/ui/data-missing";

type Layer = { key: string; label: string; hint: string; notes: string[] };

/** Pyramide en trois paliers (tête, cœur, fond), du plus volatil au plus tenace. */
export function NotePyramid({ top, heart, base, flat, highlight }: { top: string[]; heart: string[]; base: string[]; flat: string[]; highlight?: Set<string> }) {
  const layers: Layer[] = [
    { key: "top", label: "Tête", hint: "les premières minutes", notes: top },
    { key: "heart", label: "Cœur", hint: "après 30 minutes", notes: heart },
    { key: "base", label: "Fond", hint: "le sillage durable", notes: base },
  ];
  const hasPyramid = layers.some((l) => l.notes.length);

  if (!hasPyramid && flat.length) {
    return (
      <div>
        <p className="mb-3 text-sm text-muted">La source ne publie pas de pyramide : notes clés, sans ordre.</p>
        <Chips notes={flat} highlight={highlight} />
      </div>
    );
  }
  if (!hasPyramid) return <DataMissing label="Pyramide non renseignée par la source" />;

  return (
    <ol className="relative space-y-6 border-l border-border-strong pl-6">
      {layers.map((l, i) => (
        <li key={l.key} className="relative">
          <span aria-hidden className="absolute -left-[29px] top-1.5 size-[9px] rounded-full border border-accent bg-background" style={{ opacity: 1 - i * 0.2 }} />
          <p className="mb-2.5 flex items-baseline gap-3">
            <span className="font-serif text-xl">{l.label}</span>
            <span className="text-xs text-muted">{l.hint}</span>
          </p>
          {l.notes.length ? <Chips notes={l.notes} highlight={highlight} /> : <DataMissing />}
        </li>
      ))}
    </ol>
  );
}

export function Chips({ notes, highlight }: { notes: string[]; highlight?: Set<string> }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {notes.map((n) => {
        const on = highlight?.has(n.toLowerCase());
        return (
          <li
            key={n}
            className={
              on
                ? "rounded-full border border-accent bg-accent-soft px-3 py-1 text-[13px] text-accent"
                : "rounded-full border border-border bg-surface px-3 py-1 text-[13px]"
            }
          >
            {n}
          </li>
        );
      })}
    </ul>
  );
}
