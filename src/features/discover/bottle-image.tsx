"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Photo du flacon, chargée en fondu, sur fond ivoire.
 * Sans photo (ou si elle ne charge pas) : une étiquette typographique, jamais un faux flacon.
 */
export function BottleImage({
  src,
  alt,
  name,
  brand,
  className,
  sizes = "(min-width: 1024px) 22vw, 45vw",
  priority = false,
  label = "full",
}: {
  src: string | null;
  alt: string;
  name?: string;
  brand?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  label?: "full" | "mono" | "none";
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const show = src && !failed;

  return (
    <div
      className={cn(
        "relative isolate flex aspect-[4/5] items-center justify-center overflow-hidden rounded-[2px] bg-surface-muted",
        // En mode sombre, la photo garde un fond papier clair : les packshots sur fond blanc s'y fondent sans cadre
        show && "dark:bg-[#ebe4d8]",
        className,
      )}
    >
      {/* lumière douce, façon studio */}
      <span aria-hidden className={`pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_50%_10%,rgb(255_255_255/0.75),transparent_60%)] ${show ? "" : "dark:bg-[radial-gradient(120%_80%_at_50%_10%,rgb(255_255_255/0.05),transparent_60%)]"}`} />
      {show ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          quality={80}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            "object-contain p-[9%] mix-blend-multiply transition-[opacity,transform] duration-700 ease-[var(--ease-out-soft)]",
            loaded ? "opacity-100" : "opacity-0",
            "group-hover:scale-[1.04]",
          )}
        />
      ) : (
        <Label name={name} brand={brand} variant={label} alt={alt} />
      )}
      {show && !loaded ? <span aria-hidden className="absolute inset-0 animate-pulse bg-surface-strong/40" /> : null}
    </div>
  );
}

function Label({ name, brand, variant, alt }: { name?: string; brand?: string; variant: "full" | "mono" | "none"; alt: string }) {
  if (variant === "none" || !name) return <span className="sr-only">{alt} (photo non disponible)</span>;
  const initials = (brand || name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  if (variant === "mono") {
    return (
      <span role="img" aria-label={`${alt}, photo non disponible`} className="font-serif text-[1.35rem] italic text-decorative">
        {initials}
      </span>
    );
  }
  return (
    <span role="img" aria-label={`${alt}, photo non disponible`} className="flex h-[78%] w-[66%] flex-col items-center justify-center border border-border-strong px-3 text-center">
      <span className="eyebrow line-clamp-2 text-[9px] text-muted">{brand}</span>
      <span className="my-3 h-px w-6 bg-border-strong" />
      <span className="line-clamp-3 font-serif text-[clamp(1rem,2.4vw,1.5rem)] italic leading-tight text-foreground/80">{name}</span>
    </span>
  );
}
