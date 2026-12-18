export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="border-t border-foreground pt-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">{label}</p>
      <p className="tabular mt-2 font-serif text-3xl font-normal leading-none">{value}</p>
      {hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

/** Répartition en barres horizontales : lisible sur mobile, sans légende à décoder. */
export function Breakdown({ title, items, max = 5, unit = "" }: { title: string; items: { label: string; count: number }[]; max?: number; unit?: string }) {
  const shown = items.slice(0, max);
  const top = Math.max(1, ...shown.map((i) => i.count));
  const rest = items.slice(max).reduce((s, i) => s + i.count, 0);
  return (
    <div className="border-t border-foreground pt-3">
      <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">{title}</p>
      <ul className="space-y-2">
        {shown.map((i) => (
          <li key={i.label} className="grid grid-cols-[minmax(0,8rem)_1fr_2.25rem] items-center gap-3 text-sm">
            <span className="truncate">{i.label}</span>
            <span className="h-px bg-border">
              <span className="block h-[3px] -translate-y-px bg-foreground" style={{ width: `${(i.count / top) * 100}%` }} />
            </span>
            <span className="tabular text-right text-muted">{i.count}{unit}</span>
          </li>
        ))}
      </ul>
      {rest && !unit ? <p className="mt-2 text-xs text-muted">+ {rest} autre{rest > 1 ? "s" : ""}</p> : null}
    </div>
  );
}
