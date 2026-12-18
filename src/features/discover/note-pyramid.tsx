import { DataMissing } from "@/components/ui/data-missing";

type Layer = { key: string; label: string; hint: string; notes: string[] };

/** Pyramide en trois bandes empilées, plus lisible sur mobile qu'un triangle. */
export function NotePyramid({ top, heart, base, flat }: { top: string[]; heart: string[]; base: string[]; flat: string[] }) {
  const layers: Layer[] = [
    { key: "top", label: "Tête", hint: "les premières minutes", notes: top },
    { key: "heart", label: "Cœur", hint: "après 30 minutes", notes: heart },
    { key: "base", label: "Fond", hint: "le sillage durable", notes: base },
  ];
  const hasPyramid = layers.some((l) => l.notes.length);

  if (!hasPyramid && flat.length) {
    return (
      <div>
        <p className="mb-3 text-sm text-muted">La source ne publie pas de pyramide : notes listées sans ordre.</p>
        <NoteChips notes={flat} />
      </div>
    );
  }
  if (!hasPyramid) return <DataMissing label="Pyramide non renseignée par la source" />;

  return (
    <ol className="space-y-3">
      {layers.map((l, i) => (
        <li key={l.key} className="rounded-xl border border-border bg-surface p-4" style={{ marginInline: `${(2 - i) * 4}%` }}>
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <span className="font-serif text-lg font-semibold">{l.label}</span>
            <span className="text-xs text-muted">{l.hint}</span>
          </div>
          {l.notes.length ? <NoteChips notes={l.notes} /> : <DataMissing />}
        </li>
      ))}
    </ol>
  );
}

function NoteChips({ notes }: { notes: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {notes.map((n) => (
        <li key={n} className="rounded-full border border-border px-3 py-1 text-sm">
          {n}
        </li>
      ))}
    </ul>
  );
}
