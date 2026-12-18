"use client";

import { usePathname } from "next/navigation";
import { BottomLinks, SidebarLinks } from "./nav-lists";

export function ActiveSidebarLinks() {
  return <SidebarLinks pathname={usePathname()} />;
}

export function ActiveBottomLinks() {
  return <BottomLinks pathname={usePathname()} />;
}
