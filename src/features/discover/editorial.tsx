import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BottleImage } from "./bottle-image";
import { pickHref, type House, type Pick, type Theme } from "@/lib/catalog/editorial.server";
import { cn } from "@/lib/utils";

export const TONES: Record<Theme["tone"], string> = {
  ivory: "bg-surface-strong text-foreground",
  beige: "bg-[#d8c8b5] text-[#382a24]",
  bordeaux: "bg-[#713d43] text-[#faf8f4]",
  brown: "bg-[#382a24] text-[#f5f1e9]",
};

/** Bandeau d'ouverture : titre de saison et trois parfums en composition asymétrique. */
export function Hero({ theme, picks, search }: { theme: Theme; picks: Pick[]; search: React.ReactNode }) {
  const [main, ...rest] = picks;
  const season = theme.title.split(" ");
  const last = season.pop();
  return (
    <section className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-end md:gap-12">
      <div className="animate-rise">
        <p className="eyebrow text-accent">Sélection de saison</p>
        <h1 className="mt-4 font-serif text-[2.9rem] leading-[0.98] tracking-[-0.025em] md:text-[4.4rem]">
          {season.join(" ")} <em className="text-accent">{last}</em>
        </h1>
        <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-muted">{theme.blurb}</p>
        <div className="mt-8">{search}</div>
        <Link href={`/theme/${theme.id}`} className="mt-6 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-foreground hover:text-accent">
          Voir toute la sélection <ArrowRight className="size-3.5" />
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
    <Link href={pickHref(pick)} prefetch={false} className={cn("animate-rise group relative block overflow-hidden", className)} style={{ "--i": index } as React.CSSProperties}>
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
        <p className="absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-[#382a24]/80 to-transparent p-5 pt-16 font-serif text-[15px] italic leading-snug text-[#faf8f4] md:block">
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
          {kicker ? <p className="eyebrow mb-2 text-accent">{kicker}</p> : null}
          <h2 className="font-serif text-[1.9rem] leading-tight md:text-[2.4rem]">{title}</h2>
        </div>
        {href ? (
          <Link href={href} className="shrink-0 text-[12px] font-semibold uppercase tracking-[0.14em] text-muted hover:text-accent">
            Tout voir
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function ScrollRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("scrollbar-none -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0", className)}>{children}</ul>;
}

export function ThemeCard({ theme, index = 0 }: { theme: Theme; index?: number }) {
  return (
    <Link
      href={`/theme/${theme.id}`}
      className={cn("animate-rise group flex aspect-[4/5] flex-col justify-between rounded-[2px] p-5 md:aspect-[5/4] transition-transform duration-300 hover:-translate-y-1 md:p-7", TONES[theme.tone])}
      style={{ "--i": index } as React.CSSProperties}
    >
      <span className="eyebrow opacity-70">{theme.kicker}</span>
      <span>
        <span className="block font-serif text-[1.7rem] leading-[1.05] md:text-[2.1rem]">{theme.title}</span>
        <span className="mt-3 block text-[13px] leading-relaxed opacity-80">{theme.blurb}</span>
        <span className="mt-5 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em]">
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
      className="animate-rise group flex h-full flex-col justify-between rounded-[2px] border border-border bg-surface p-5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-border-strong"
      style={{ "--i": index } as React.CSSProperties}
    >
      <span className="eyebrow text-muted">{[house.country, house.founded ? `depuis ${house.founded}` : null].filter(Boolean).join(" · ")}</span>
      <span className="mt-8 block font-serif text-[1.6rem] leading-tight group-hover:text-accent">{house.name}</span>
      <span className="mt-3 block text-xs leading-relaxed text-muted">
        {house.knownFor.length ? <>Connue pour {house.knownFor.slice(0, 3).join(", ")}</> : `${house.count} parfums répertoriés`}
      </span>
    </Link>
  );
}
