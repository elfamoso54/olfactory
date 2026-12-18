export function AccordBars({ accords }: { accords: { name: string; strength: number | null }[] }) {
  if (accords.every((a) => a.strength === null)) {
    return (
      <div>
        <p className="font-serif text-xl leading-snug">{accords.map((a) => a.name).join(", ")}</p>
        <p className="mt-2 text-xs text-muted">Du plus au moins marqué, selon la source (intensité chiffrée non publiée).</p>
      </div>
    );
  }
  const sorted = [...accords].sort((a, b) => (b.strength ?? 0) - (a.strength ?? 0));
  return (
    <ul className="space-y-3">
      {sorted.map((a) => (
        <li key={a.name} className="grid grid-cols-[7rem_1fr] items-center gap-3 text-sm">
          <span className="truncate">{a.name}</span>
          {a.strength === null ? (
            <span className="text-xs text-muted">intensité non renseignée</span>
          ) : (
            <span className="h-px bg-border" aria-label={`${Math.round(a.strength * 100)} %`}>
              <span className="block h-[3px] -translate-y-px bg-foreground" style={{ width: `${Math.max(a.strength * 100, 4)}%` }} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
