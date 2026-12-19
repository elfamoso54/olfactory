import Link from "next/link";
import { FragranceTile, TileBadge } from "@/features/discover/fragrance-tile";
import { budgetPrice, type Wish } from "@/features/wishlist/queries";
import { eur } from "@/lib/form";

export const PRIORITY = { 1: "Haute", 2: "Moyenne", 3: "Un jour" } as const;

/** Carte d'envie : photo, priorité, prix, et raccourci « Je l'ai acheté ». */
export function WishTile({ w, index }: { w: Wish; index: number }) {
  const f = w.fragrance;
  const buy = new URLSearchParams({ wish: w.id });
  if (w.fragrance_id) buy.set("fragrance", w.fragrance_id);
  if (w.manual_fragrance_id) buy.set("manual", w.manual_fragrance_id);
  const price = budgetPrice(w);
  if (price !== null) buy.set("price", String(price));
  const prices = [w.target_price !== null ? `Souhaité ${eur(w.target_price)}` : null, w.indicative_price !== null ? `Indicatif ${eur(w.indicative_price)}` : null].filter(Boolean).join(" · ");

  return (
    <li>
      <FragranceTile
        href={`/wishlist/${w.id}`}
        name={f.name}
        brand={f.brand}
        imageUrl={f.imageUrl}
        index={index}
        badge={<TileBadge tone={w.priority === 1 ? "accent" : "light"}>{PRIORITY[w.priority]}</TileBadge>}
        meta={prices || "Prix non renseigné"}
        footer={w.comment ? <p className="mt-1.5 line-clamp-2 text-[13px] text-muted">« {w.comment} »</p> : null}
      />
      <Link href={`/collection/new?${buy}`} className="mt-2 inline-flex text-[14px] text-[#0066cc] hover:underline dark:text-[#2997ff]">
        Je l&apos;ai acheté →
      </Link>
    </li>
  );
}
