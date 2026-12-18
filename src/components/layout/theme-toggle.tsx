"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const subscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Passer en mode clair" : "Passer en mode sombre"}
      className="flex items-center gap-3 px-3 py-2.5 text-sm text-muted transition-colors hover:text-foreground"
    >
      {dark ? <Sun className="size-[18px]" strokeWidth={1.5} aria-hidden /> : <Moon className="size-[18px]" strokeWidth={1.5} aria-hidden />}
      <span>{mounted ? (dark ? "Mode clair" : "Mode sombre") : "Thème"}</span>
    </button>
  );
}
