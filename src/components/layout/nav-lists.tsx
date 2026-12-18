import Link from "next/link";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { MOBILE_LEFT, MOBILE_RIGHT, NAV_ITEMS, isActive, type NavItem } from "./nav-items";

/** Rendu pur des menus (sans hook) : pré-rendu avec un chemin vide, puis côté client. */
export function TopLinks({ pathname }: { pathname: string }) {
  return (
    <ul className="flex items-center gap-1">
      {NAV_ITEMS.filter((i) => i.href !== "/profile").map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] transition-colors",
                active ? "bg-surface-strong/70 font-medium text-foreground" : "text-muted hover:text-foreground",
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
    <ul className="mx-auto grid h-[62px] max-w-md grid-cols-5 items-center px-2">
      {pick(MOBILE_LEFT).map((item) => (
        <MobileTab key={item.href} item={item} active={isActive(pathname, item.href)} />
      ))}
      <li className="flex justify-center">
        <Link
          href="/journal/new"
          aria-label="Noter un essai"
          className="relative flex size-[50px] -translate-y-2 items-center justify-center rounded-full bg-foreground text-background shadow-[0_10px_24px_-8px_rgb(0_0_0/0.45)] transition-transform before:absolute before:-inset-[2px] before:-z-10 before:rounded-full before:bg-[image:var(--grad-ink)] before:opacity-80 active:scale-95"
        >
          <Plus className="size-6" strokeWidth={2} />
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
        className={cn("flex h-14 flex-col items-center justify-center gap-1 transition-colors", active ? "text-foreground" : "text-decorative active:text-foreground")}
      >
        <Icon className="size-[23px]" strokeWidth={active ? 2 : 1.5} aria-hidden />
        <span className={cn("text-[10px] tracking-[0.01em]", active && "font-semibold")}>{item.label}</span>
      </Link>
    </li>
  );
}
