import Link from "next/link";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, isActive, type NavItem } from "./nav-items";
import { Plus } from "lucide-react";

/** Rendu pur des menus (sans hook) : utilisé pré-rendu (pathname vide) puis côté client. */
export function SidebarLinks({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Navigation principale" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
              active ? "bg-surface font-medium text-foreground" : "text-muted hover:text-foreground",
            )}
          >
            <item.icon className={cn("size-[18px]", active && "text-accent")} strokeWidth={1.5} aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomLinks({ pathname }: { pathname: string }) {
  const mobile = NAV_ITEMS.filter((i) => i.mobile);
  return (
    <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-center">
      {mobile.slice(0, 2).map((item) => (
        <MobileTab key={item.href} item={item} active={isActive(pathname, item.href)} />
      ))}
      <li className="flex justify-center">
        <Link
          href="/journal/new"
          aria-label="Nouvelle découverte"
          className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-sm"
        >
          <Plus className="size-6" strokeWidth={1.75} aria-hidden />
        </Link>
      </li>
      {mobile.slice(2).map((item) => (
        <MobileTab key={item.href} item={item} active={isActive(pathname, item.href)} />
      ))}
    </ul>
  );
}

function MobileTab({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <li>
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn("flex flex-col items-center gap-1 text-[11px] transition-colors", active ? "text-accent" : "text-muted")}
      >
        <item.icon className="size-[22px]" strokeWidth={active ? 1.75 : 1.5} aria-hidden />
        {item.label}
      </Link>
    </li>
  );
}
