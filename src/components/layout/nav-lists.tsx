import Link from "next/link";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { MOBILE_LEFT, MOBILE_RIGHT, NAV_ITEMS, isActive, type NavItem } from "./nav-items";

/** Rendu pur des menus (sans hook) : pré-rendu avec un chemin vide, puis côté client. */
export function TopLinks({ pathname }: { pathname: string }) {
  return (
    <ul className="flex items-center gap-5 lg:gap-6">
      {NAV_ITEMS.filter((i) => i.href !== "/profile").map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative whitespace-nowrap py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-accent after:transition-transform after:duration-300",
                active ? "text-foreground after:scale-x-100" : "text-muted after:scale-x-0 hover:text-foreground hover:after:scale-x-100",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function BottomLinks({ pathname }: { pathname: string }) {
  const pick = (hrefs: string[]) => hrefs.map((h) => NAV_ITEMS.find((i) => i.href === h)!);
  return (
    <ul className="mx-auto grid h-[68px] max-w-md grid-cols-5 items-center px-2">
      {pick(MOBILE_LEFT).map((item) => (
        <MobileTab key={item.href} item={item} active={isActive(pathname, item.href)} />
      ))}
      <li className="flex justify-center">
        <Link
          href="/journal/new"
          aria-label="Noter un essai"
          className="flex size-[52px] -translate-y-3 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-[0_8px_20px_-6px_rgb(113_61_67/0.55)] transition-transform active:scale-95"
        >
          <Plus className="size-6" strokeWidth={1.5} />
        </Link>
      </li>
      {pick(MOBILE_RIGHT).map((item) => (
        <MobileTab key={item.href} item={item} active={isActive(pathname, item.href)} />
      ))}
    </ul>
  );
}

function MobileTab({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn("flex h-14 flex-col items-center justify-center gap-1 transition-colors", active ? "text-accent" : "text-muted active:text-foreground")}
      >
        <Icon className="size-[22px]" strokeWidth={active ? 1.75 : 1.25} aria-hidden />
        <span className={cn("text-[10px] tracking-[0.04em]", active && "font-semibold")}>{item.label}</span>
      </Link>
    </li>
  );
}
