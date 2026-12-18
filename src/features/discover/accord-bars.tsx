/** Accords principaux. Sans intensité chiffrée, l'ordre de la source est montré par la taille, sans inventer de valeur. */
export function AccordBars({ accords }: { accords: { name: string; strength: number | null }[] }) {
  if (accords.every((a) => a.strength === null)) {
    return (
      <div>
        <ul className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
          {accords.map((a, i) => (
            <li key={a.name} className="font-serif leading-tight" style={{ fontSize: `${Math.max(1.05, 1.9 - i * 0.2)}rem`, opacity: Math.max(0.55, 1 - i * 0.12) }}>
              {i === 0 ? <em className="text-accent">{a.name}</em> : a.name}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Du plus au moins marqué, selon la source (intensité chiffrée non publiée).</p>
      </div>
    );
  }
  const sorted = [...accords].sort((a, b) => (b.strength ?? 0) - (a.strength ?? 0));
  return (
    <ul className="space-y-3">
      {sorted.map((a) => (
        <li key={a.name} className="text-sm">
          <div className="mb-1.5 flex justify-between">
            <span>{a.name}</span>
            {a.strength !== null ? <span className="tabular text-xs text-muted">{Math.round(a.strength * 100)} %</span> : null}
          </div>
          {a.strength === null ? (
            <span className="text-xs text-muted">intensité non renseignée</span>
          ) : (
            <span className="block h-[3px] rounded-full bg-border">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(a.strength * 100, 4)}%` }} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
