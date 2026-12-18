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
      <BottleImage src={imageUrl} alt={`${name} — ${brand}`} className="transition-transform duration-200 group-hover:-translate-y-0.5 group-focus-visible:ring-2 group-focus-visible:ring-ring" />
      <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{brand}</p>
      <p className="mt-0.5 font-serif text-lg font-semibold leading-snug">{name}</p>
      {meta ? <p className="mt-0.5 text-xs text-muted">{meta}</p> : null}
    </Link>
  );
}
