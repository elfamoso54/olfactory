import { Compass, Gem, Heart, NotebookPen, UserRound, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; mobile: boolean };

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Discover", icon: Compass, mobile: true },
  { href: "/collection", label: "Collection", icon: Gem, mobile: true },
  { href: "/journal", label: "Journal", icon: NotebookPen, mobile: true },
  { href: "/wishlist", label: "Wishlist", icon: Heart, mobile: false },
  { href: "/profile", label: "Profil", icon: UserRound, mobile: true },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" || pathname.startsWith("/fragrance") || pathname.startsWith("/search") : pathname.startsWith(href);
}
