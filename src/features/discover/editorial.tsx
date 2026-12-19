import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BottleImage } from "./bottle-image";
import { pickHref, type House, type Pick, type Theme } from "@/lib/catalog/editorial.server";
import { cn } from "@/lib/utils";

/** Ambiances des collections : dégradés doux, comme des matières (lumière, sable, pétale, graphite). */
export const TONES: Record<Theme["tone"], string> = {
  ivory: "bg-[linear-gradient(150deg,#f5f5f7_0%,#e9eef5_100%)] text-[#1d1d1f]",
  beige: "bg-[linear-gradient(150deg,#f6ede3_0%,#e6d3bf_100%)] text-[#1d1d1f]",
  bordeaux: "bg-[linear-gradient(150deg,#f7e8ec_0%,#d9b3c2_100%)] text-[#1d1d1f]",
  brown: "bg-[linear-gradient(150deg,#2c2c2e_0%,#1d1d1f_60%,#3a2f28_100%)] text-[#f5f5f7]",
};

/** Bandeau d'ouverture : titre de saison et trois parfums en composition asymétrique. */
export function Hero({ theme, picks, search }: { theme: Theme; picks: Pick[]; search: React.ReactNode }) {
  const [main, ...rest] = picks;
  const season = theme.title.split(" ");
  const last = season.pop();
  return (
    <section className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-end md:gap-12">
      <div className="animate-rise">
        <p className="eyebrow text-muted">Sélection de saison</p>
        <h1 className="mt-3 font-serif text-[2.75rem] leading-[1.02] md:text-[4.5rem]">
          {season.join(" ")} <em>{last}</em>
        </h1>
        <p className="mt-4 max-w-sm text-[17px] leading-snug text-muted">{theme.blurb}</p>
        <div className="mt-8">{search}</div>
        <Link href={`/theme/${theme.id}`} className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-medium text-[#0066cc] hover:underline dark:text-[#2997ff]">
          Voir toute la sélection <ArrowRight className="size-4" />
        </Link>
      </div>
      {main ? (
        <div className="grid grid-cols-[1.35fr_1fr] gap-3 md:gap-4">
          <PickCard pick={main} className="row-span-2" large index={1} />
          {rest.slice(0, 2).map((p, i) => (
            <PickCard key={p.externalId} pick={p} index={i + 2} />
          ))}
        </div>
      ) : null}
    </section>
  );
}

function PickCard({ pick, className, large = false, index = 0 }: { pick: Pick; className?: string; large?: boolean; index?: number }) {
  return (
    <Link href={pickHref(pick)} prefetch={false} className={cn("animate-rise group relative block overflow-hidden rounded-[22px] [transform:translateZ(0)]", className)} style={{ "--i": index } as React.CSSProperties}>
      <BottleImage
        src={pick.imageUrl}
        alt={`${pick.name}, ${pick.brand}`}
        name={pick.name}
        brand={pick.brand}
        label={large ? "full" : "full"}
        className={cn("h-full transition-shadow duration-300 group-hover:shadow-soft", large ? "aspect-[3/4] md:aspect-auto md:min-h-[460px]" : "aspect-square")}
        sizes={large ? "(min-width: 768px) 30vw, 55vw" : "(min-width: 768px) 20vw, 40vw"}
      />
      {large && pick.character ? (
        <p className="absolute inset-x-3 bottom-3 hidden translate-y-2 rounded-2xl bg-white/75 p-4 text-[14px] leading-snug text-[#1d1d1f] opacity-0 backdrop-blur-xl transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:block">
          {pick.character}
        </p>
      ) : null}
    </Link>
  );
}

/** Rangée défilante (mobile) / grille (ordinateur). */
export function Rail({ title, kicker, href, children }: { title: string; kicker?: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="mt-16 md:mt-24">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          {kicker ? <p className="eyebrow mb-1 text-muted">{kicker}</p> : null}
          <h2 className="font-serif text-[1.75rem] leading-tight md:text-[2.5rem]">{title}</h2>
        </div>
        {href ? (
          <Link href={href} className="shrink-0 text-[15px] text-[#0066cc] hover:underline dark:text-[#2997ff]">
            Tout voir
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function ScrollRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("scrollbar-none -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0", className)}>{children}</ul>;
}

export function ThemeCard({ theme, index = 0 }: { theme: Theme; index?: number }) {
  return (
    <Link
      href={`/theme/${theme.id}`}
      className={cn("animate-rise group flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-[28px] p-6 transition-transform duration-500 ease-[var(--ease-out-soft)] hover:scale-[1.015] active:scale-[0.98] dark:ring-1 dark:ring-white/10 md:aspect-[5/4] md:p-8", TONES[theme.tone])}
      style={{ "--i": index } as React.CSSProperties}
    >
      <span className="eyebrow opacity-60">{theme.kicker}</span>
      <span>
        <span className="block font-serif text-[1.75rem] leading-[1.05] md:text-[2.2rem]">{theme.title}</span>
        <span className="mt-2 block text-[14px] leading-snug opacity-75">{theme.blurb}</span>
        <span className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-white/25 px-4 text-[14px] font-medium backdrop-blur-md">
          Explorer <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
        </span>
      </span>
    </Link>
  );
}

export function HouseCard({ house, index = 0 }: { house: House; index?: number }) {
  return (
    <Link
      href={`/search?q=${encodeURIComponent(house.name)}`}
      className="animate-rise group flex h-full flex-col justify-between rounded-[22px] bg-surface p-5 shadow-soft transition-transform duration-500 ease-[var(--ease-out-soft)] hover:scale-[1.015] active:scale-[0.98] dark:bg-surface"
      style={{ "--i": index } as React.CSSProperties}
    >
      <span className="text-[12px] font-medium text-muted">{[house.country, house.founded ? `depuis ${house.founded}` : null].filter(Boolean).join(" · ")}</span>
      <span className="mt-8 block font-serif text-[1.5rem] leading-tight">{house.name}</span>
      <span className="mt-3 block text-xs leading-relaxed text-muted">
        {house.knownFor.length ? <>Connue pour {house.knownFor.slice(0, 3).join(", ")}</> : `${house.count} parfums répertoriés`}
      </span>
    </Link>
  );
}
