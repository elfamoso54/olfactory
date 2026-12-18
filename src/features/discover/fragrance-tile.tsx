import Link from "next/link";
import { BottleImage } from "./bottle-image";

export function FragranceTile({
  href,
  name,
  brand,
  meta,
  imageUrl,
  prefetch,
}: {
  href: string;
  name: string;
  brand: string;
  meta?: string | null;
  imageUrl: string | null;
  prefetch?: boolean;
}) {
  return (
    <Link href={href} prefetch={prefetch} className="group block focus-visible:outline-none">
      <BottleImage src={imageUrl} alt={`${name} — ${brand}`} className="transition-opacity duration-200 group-hover:opacity-90 group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-foreground" />
      <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{brand}</p>
      <p className="mt-1 font-serif text-[17px] leading-snug">{name}</p>
      {meta ? <p className="mt-0.5 text-xs text-muted">{meta}</p> : null}
    </Link>
  );
}
