import Link from "next/link";
import { BottleImage } from "./bottle-image";
import { cn } from "@/lib/utils";

/** Carte parfum : grande photo sur fond studio, marque discrète, nom appuyé. */
export function FragranceTile({
  href,
  name,
  brand,
  meta,
  imageUrl,
  prefetch,
  badge,
  index = 0,
  size = "md",
  footer,
}: {
  href: string;
  name: string;
  brand: string;
  meta?: React.ReactNode;
  imageUrl: string | null;
  prefetch?: boolean;
  badge?: React.ReactNode;
  index?: number;
  size?: "md" | "lg";
  footer?: React.ReactNode;
}) {
  return (
    <Link href={href} prefetch={prefetch} className="animate-rise group block focus-visible:outline-none" style={{ "--i": index } as React.CSSProperties}>
      <div className="relative rounded-[22px] transition-[box-shadow,transform] duration-500 ease-[var(--ease-out-soft)] group-hover:shadow-soft group-active:scale-[0.98] group-focus-visible:ring-2 group-focus-visible:ring-ring">
        <BottleImage src={imageUrl} alt={`${name}, ${brand}`} name={name} brand={brand} sizes={size === "lg" ? "(min-width: 768px) 40vw, 90vw" : undefined} />
        {badge ? <span className="absolute left-2.5 top-2.5">{badge}</span> : null}
      </div>
      <p className="mt-3 truncate text-[12px] font-medium text-muted">{brand}</p>
      <p className={cn("mt-0.5 font-serif leading-tight", size === "lg" ? "text-[1.4rem]" : "text-[1.05rem]")}>{name}</p>
      {meta ? <p className="mt-1 line-clamp-2 text-xs text-muted">{meta}</p> : null}
      {footer}
    </Link>
  );
}

export function TileBadge({ children, tone = "light" }: { children: React.ReactNode; tone?: "light" | "accent" }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold backdrop-blur-md",
        tone === "accent" ? "bg-foreground text-background" : "bg-white/80 text-[#1d1d1f]",
      )}
    >
      {children}
    </span>
  );
}

export function TileGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4", className)}>{children}</ul>;
}

/** Niveau restant dans le flacon (donnée saisie par toi). */
export function LevelBar({ pct }: { pct: number }) {
  return (
    <span className="mt-2.5 flex items-center gap-2" aria-label={`${pct} % restant`}>
      <span className="h-[5px] flex-1 rounded-full bg-surface-strong">
        <span className="block h-full rounded-full bg-[image:var(--grad-ink)]" style={{ width: `${pct}%` }} />
      </span>
      <span className="tabular text-[11px] text-muted">{pct} %</span>
    </span>
  );
}
