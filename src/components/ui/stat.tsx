import { cn } from "@/lib/utils";

/** Chiffre clé : grand chiffre en serif, libellé discret. */
export function Stat({ label, value, hint, className }: { label: string; value: React.ReactNode; hint?: string; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="tabular font-serif text-[2rem] leading-none md:text-[2.5rem]">{value}</p>
      <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</p>
      {hint ? <p className="mt-1 text-xs text-decorative">{hint}</p> : null}
    </div>
  );
}

/** Rangée de chiffres clés sur fond ivoire, séparés par de fins filets verticaux. */
export function StatRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-y-6 rounded-[2px] bg-surface-muted px-5 py-6 md:flex md:divide-x md:divide-border-strong md:px-0", className)}>
      {Array.isArray(children)
        ? children.filter(Boolean).map((c, i) => (
            <div key={i} className="md:flex-1 md:px-8">
              {c}
            </div>
          ))
        : children}
    </div>
  );
}

/** Répartition en barres horizontales : lisible sur mobile, sans légende à décoder. */
export function Breakdown({ title, items, max = 5, unit = "" }: { title: string; items: { label: string; count: number }[]; max?: number; unit?: string }) {
  const shown = items.slice(0, max);
  const top = Math.max(1, ...shown.map((i) => i.count));
  const rest = items.slice(max).reduce((s, i) => s + i.count, 0);
  return (
    <div>
      <p className="mb-4 section-title">{title}</p>
      <ul className="space-y-3">
        {shown.map((i, idx) => (
          <li key={i.label} className="text-sm">
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="truncate">{i.label}</span>
              <span className="tabular text-xs text-muted">
                {i.count}
                {unit}
              </span>
            </div>
            <span className="block h-[3px] rounded-full bg-border">
              <span
                className="block h-full origin-left rounded-full bg-accent transition-transform duration-700 ease-[var(--ease-out-soft)]"
                style={{ width: `${(i.count / top) * 100}%`, opacity: 1 - idx * 0.12 }}
              />
            </span>
          </li>
        ))}
      </ul>
      {rest && !unit ? <p className="mt-3 text-xs text-muted">+ {rest} autre{rest > 1 ? "s" : ""}</p> : null}
    </div>
  );
}
