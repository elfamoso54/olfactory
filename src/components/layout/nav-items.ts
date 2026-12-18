import { Compass, Gem, Heart, NotebookPen, UserRound, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Découvrir", icon: Compass },
  { href: "/collection", label: "Collection", icon: Gem },
  { href: "/journal", label: "Journal", icon: NotebookPen },
  { href: "/wishlist", label: "Envies", icon: Heart },
  { href: "/profile", label: "Profil", icon: UserRound },
];

/** Onglets du bas sur mobile, de part et d'autre du bouton central « Noter ». */
export const MOBILE_LEFT = ["/", "/collection"];
export const MOBILE_RIGHT = ["/journal", "/profile"];

export function isActive(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/" || pathname.startsWith("/fragrance") || pathname.startsWith("/search") || pathname.startsWith("/compare")
    : pathname.startsWith(href);
}
