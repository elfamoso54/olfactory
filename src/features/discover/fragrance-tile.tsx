import Link from "next/link";
import { BottleImage } from "./bottle-image";
import { cn } from "@/lib/utils";

/** Carte parfum : grande photo sur fond ivoire, marque en capitales, nom en serif. */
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
      <div className="relative transition-shadow duration-300 group-hover:shadow-soft group-focus-visible:ring-2 group-focus-visible:ring-accent">
        <BottleImage src={imageUrl} alt={`${name}, ${brand}`} name={name} brand={brand} sizes={size === "lg" ? "(min-width: 768px) 40vw, 90vw" : undefined} />
        {badge ? <span className="absolute left-2.5 top-2.5">{badge}</span> : null}
      </div>
      <p className="eyebrow mt-3.5 truncate text-muted">{brand}</p>
      <p className={cn("mt-1 font-serif leading-snug transition-colors group-hover:text-accent", size === "lg" ? "text-2xl" : "text-[1.15rem]")}>{name}</p>
      {meta ? <p className="mt-1 line-clamp-2 text-xs text-muted">{meta}</p> : null}
      {footer}
    </Link>
  );
}

export function TileBadge({ children, tone = "light" }: { children: React.ReactNode; tone?: "light" | "accent" }) {
  return (
    <span
      className={cn(
        "eyebrow inline-flex h-6 items-center rounded-full px-2.5 text-[9.5px] backdrop-blur",
        tone === "accent" ? "bg-accent text-accent-foreground" : "bg-surface/85 text-foreground",
      )}
    >
      {children}
    </span>
  );
}

export function TileGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 md:gap-x-6 lg:grid-cols-4", className)}>{children}</ul>;
}

/** Niveau restant dans le flacon (donnée saisie par toi). */
export function LevelBar({ pct }: { pct: number }) {
  return (
    <span className="mt-2.5 flex items-center gap-2" aria-label={`${pct} % restant`}>
      <span className="h-[3px] flex-1 rounded-full bg-border">
        <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </span>
      <span className="tabular text-[11px] text-muted">{pct} %</span>
    </span>
  );
}
