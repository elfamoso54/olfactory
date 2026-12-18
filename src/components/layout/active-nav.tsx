"use client";

import { usePathname } from "next/navigation";
import { BottomLinks, TopLinks } from "./nav-lists";

export function ActiveTopLinks() {
  return <TopLinks pathname={usePathname()} />;
}

export function ActiveBottomLinks() {
  return <BottomLinks pathname={usePathname()} />;
}
