import Link from "next/link";
import { cn } from "@/lib/utils";
import { NAV_ITEMS, isActive, type NavItem } from "./nav-items";

/** Rendu pur des menus (sans hook) : utilisé pré-rendu (pathname vide) puis côté client. */
export function SidebarLinks({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Navigation principale" className="flex flex-col">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "border-b border-border py-3 font-serif text-lg transition-colors",
              active ? "text-foreground" : "text-muted hover:text-foreground",
            )}
          >
            {active ? <span className="italic">{item.label}</span> : item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomLinks({ pathname }: { pathname: string }) {
  const mobile = NAV_ITEMS.filter((i) => i.mobile);
  return (
    <ul className="mx-auto flex h-16 max-w-md items-center justify-between px-6">
      {mobile.map((item) => (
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
        className={cn(
          "flex h-11 items-center text-[13px] underline-offset-[7px] transition-colors",
          active ? "font-semibold text-foreground underline" : "text-muted hover:text-foreground",
        )}
      >
        {item.label}
      </Link>
    </li>
  );
}
