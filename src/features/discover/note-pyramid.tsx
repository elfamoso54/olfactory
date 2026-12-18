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
    <dl className="divide-y divide-border border-y border-border">
      {layers.map((l) => (
        <div key={l.key} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4 py-3.5">
          <dt className="text-[15px] text-muted" title={l.hint}>
            {l.label}
          </dt>
          <dd className="text-[15px] leading-relaxed">{l.notes.length ? l.notes.join(", ") : <DataMissing />}</dd>
        </div>
      ))}
    </dl>
  );
}

function NoteChips({ notes }: { notes: string[] }) {
  return (
    <p className="text-[15px] leading-relaxed">{notes.join(", ")}</p>
  );
}
