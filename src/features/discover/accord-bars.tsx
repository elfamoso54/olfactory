export function AccordBars({ accords }: { accords: { name: string; strength: number | null }[] }) {
  const sorted = [...accords].sort((a, b) => (b.strength ?? 0) - (a.strength ?? 0));
  return (
    <ul className="space-y-2.5">
      {sorted.map((a) => (
        <li key={a.name} className="grid grid-cols-[7rem_1fr] items-center gap-3 text-sm">
          <span className="truncate">{a.name}</span>
          {a.strength === null ? (
            <span className="text-xs text-muted">intensité non renseignée</span>
          ) : (
            <span className="h-1.5 rounded-full bg-surface-muted" aria-label={`${Math.round(a.strength * 100)} %`}>
              <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(a.strength * 100, 4)}%` }} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
