import type { Weighted } from "./dna";

const fmt = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

/**
 * ADN olfactif : une rosace dont chaque pétale est un accord, de longueur proportionnelle à sa part.
 * Dégradé signature (ambre → lavande → bleu) ; libellés directs, table pour les lecteurs d'écran.
 */
export function DnaRosette({ accords, notes }: { accords: Weighted[]; notes: Weighted[] }) {
  const items = (accords.length >= 3 ? accords : notes).slice(0, 8);
  if (items.length < 3) return null;
  const max = Math.max(...items.map((i) => i.score));
  const size = 340;
  const c = size / 2;
  const inner = 26;
  const outer = 118;
  const step = (Math.PI * 2) / items.length;

  return (
    <figure className="mx-auto w-full max-w-[420px]">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full overflow-visible" role="img" aria-label={`ADN olfactif : ${items.map((i) => `${i.label} ${Math.round(i.score * 100)} %`).join(", ")}`}>
        <defs>
          <linearGradient id="dna-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={size} y2={size}>
            <stop offset="0%" stopColor="var(--g1)" />
            <stop offset="50%" stopColor="var(--g2)" />
            <stop offset="100%" stopColor="var(--g3)" />
          </linearGradient>
        </defs>
        {[0.33, 0.66, 1].map((r) => (
          <circle key={r} cx={c} cy={c} r={inner + (outer - inner) * r} fill="none" stroke="var(--border)" strokeWidth={1} />
        ))}
        {items.map((it, i) => {
          const a = i * step - Math.PI / 2;
          const len = inner + (outer - inner) * (it.score / max);
          const half = step * 0.36;
          const p = (ang: number, r: number) => `${c + Math.cos(ang) * r},${c + Math.sin(ang) * r}`;
          const path = `M ${p(a - half, inner)} Q ${p(a - half * 1.15, len * 0.92)} ${p(a, len)} Q ${p(a + half * 1.15, len * 0.92)} ${p(a + half, inner)} Z`;
          const lx = c + Math.cos(a) * (outer + 18);
          const ly = c + Math.sin(a) * (outer + 18);
          const anchor = Math.abs(Math.cos(a)) < 0.25 ? "middle" : Math.cos(a) > 0 ? "start" : "end";
          return (
            <g key={it.label} className="group">
              <path d={path} fill="url(#dna-grad)" fillOpacity={0.35 + 0.6 * (it.score / max)} stroke="var(--surface)" strokeWidth={3} className="origin-center transition-[fill-opacity] duration-200 group-hover:fill-opacity-100">
                <title>{`${it.label} : ${Math.round(it.score * 100)} %`}</title>
              </path>
              <text x={lx} y={ly} textAnchor={anchor} dominantBaseline="middle" className="fill-[var(--foreground)] text-[13px] font-semibold">
                {it.label}
              </text>
              <text x={lx} y={ly + 14} textAnchor={anchor} dominantBaseline="middle" className="fill-[var(--muted)] text-[10px]">
                {Math.round(it.score * 100)} %
              </text>
            </g>
          );
        })}
        <circle cx={c} cy={c} r={inner - 4} fill="var(--surface)" />
        <text x={c} y={c} textAnchor="middle" dominantBaseline="middle" className="fill-[var(--foreground)] text-[12px] font-semibold">
          ADN
        </text>
      </svg>
      <table className="sr-only">
        <caption>{accords.length >= 3 ? "Accords" : "Notes"} dominants</caption>
        <tbody>
          {items.map((i) => (
            <tr key={i.label}>
              <th scope="row">{i.label}</th>
              <td>{Math.round(i.score * 100)} %</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(2, 4)}`;

/** Évolution de la note moyenne par mois : une ligne, des points survolables, échelle fixe 0–10. */
export function RatingTrend({ data }: { data: { month: string; average: number; count: number }[] }) {
  if (data.length < 2) return <p className="text-sm text-muted">Il faut des essais notés sur au moins deux mois pour tracer l&apos;évolution.</p>;
  const w = 640;
  const h = 200;
  const pad = { l: 28, r: 12, t: 16, b: 28 };
  const x = (i: number) => pad.l + (i / (data.length - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / 10) * (h - pad.t - pad.b);
  const line = data.map((d, i) => `${i ? "L" : "M"} ${x(i)} ${y(d.average)}`).join(" ");
  const area = `${line} L ${x(data.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`;
  const lastIdx = data.length - 1;

  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible" role="img" aria-label="Évolution de ta note moyenne par mois">
        {[0, 5, 10].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={w - pad.r} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeDasharray={v === 0 ? undefined : "2 4"} />
            <text x={pad.l - 8} y={y(v)} textAnchor="end" dominantBaseline="middle" className="fill-[var(--muted)] text-[10px]">
              {v}
            </text>
          </g>
        ))}
        <defs>
          <linearGradient id="trend-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--g1)" />
            <stop offset="50%" stopColor="var(--g2)" />
            <stop offset="100%" stopColor="var(--g3)" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#trend-grad)" fillOpacity={0.1} />
        <path d={line} fill="none" stroke="url(#trend-grad)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <g key={d.month} className="group">
            <rect x={x(i) - 18} y={pad.t} width={36} height={h - pad.t - pad.b} fill="transparent">
              <title>{`${monthLabel(d.month)} : ${fmt(d.average)}/10 (${d.count} essai${d.count > 1 ? "s" : ""})`}</title>
            </rect>
            <circle cx={x(i)} cy={y(d.average)} r={i === lastIdx ? 5 : 4} fill="var(--surface)" stroke="var(--foreground)" strokeWidth={2} className="pointer-events-none transition-[r] group-hover:[r:6]" />
            {i === lastIdx || data.length <= 6 || i % Math.ceil(data.length / 6) === 0 ? (
              <text x={x(i)} y={h - 8} textAnchor="middle" className="fill-[var(--muted)] text-[10px]">
                {monthLabel(d.month)}
              </text>
            ) : null}
          </g>
        ))}
        <text x={x(lastIdx)} y={y(data[lastIdx].average) - 12} textAnchor="end" className="fill-[var(--foreground)] text-[13px] font-semibold">
          {fmt(data[lastIdx].average)}
        </text>
      </svg>
      <table className="sr-only">
        <caption>Note moyenne par mois</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.month}>
              <th scope="row">{monthLabel(d.month)}</th>
              <td>{fmt(d.average)} sur 10</td>
              <td>{d.count} essais</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
