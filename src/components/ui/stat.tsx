export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="tabular mt-1 font-serif text-3xl font-semibold leading-none">{value}</p>
      {hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

/** Répartition en barres horizontales : lisible sur mobile, sans légende à décoder. */
export function Breakdown({ title, items, max = 5 }: { title: string; items: { label: string; count: number }[]; max?: number }) {
  const shown = items.slice(0, max);
  const top = Math.max(1, ...shown.map((i) => i.count));
  const rest = items.slice(max).reduce((s, i) => s + i.count, 0);
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-surface p-4">
      <p className="mb-3 text-xs text-muted">{title}</p>
      <ul className="space-y-2">
        {shown.map((i) => (
          <li key={i.label} className="grid grid-cols-[minmax(0,8rem)_1fr_1.5rem] items-center gap-3 text-sm">
            <span className="truncate">{i.label}</span>
            <span className="h-1.5 rounded-full bg-surface-muted">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${(i.count / top) * 100}%` }} />
            </span>
            <span className="tabular text-right text-muted">{i.count}</span>
          </li>
        ))}
      </ul>
      {rest ? <p className="mt-2 text-xs text-muted">+ {rest} autre{rest > 1 ? "s" : ""}</p> : null}
    </div>
  );
}
