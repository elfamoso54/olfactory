import { Suspense } from "react";
import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { BottomLinks, SidebarLinks } from "./nav-lists";
import { ActiveBottomLinks, ActiveSidebarLinks } from "./active-nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:pl-60">
      {/* Barre latérale — ordinateur */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-border bg-background px-6 py-8 md:flex">
        <Link href="/" className="mb-1 text-[11px] font-semibold tracking-[0.32em]">
          OLFACTORY
        </Link>
        <p className="mb-10 mt-2 text-xs text-muted">Discover. Collect. Experience.</p>
        <Link
          href="/journal/new"
          className="mb-10 inline-flex h-11 items-center justify-center bg-accent text-sm font-medium text-accent-foreground transition-opacity hover:opacity-85"
        >
          Noter un essai
        </Link>
        <Suspense fallback={<SidebarLinks pathname="" />}>
          <ActiveSidebarLinks />
        </Suspense>
        <div className="mt-auto">
          <ThemeToggle />
        </div>
      </aside>

      <main className="mx-auto w-full max-w-5xl px-6 pb-28 pt-6 md:px-12 md:pb-16 md:pt-12">{children}</main>

      {/* Barre inférieure — mobile */}
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <Suspense fallback={<BottomLinks pathname="" />}>
          <ActiveBottomLinks />
        </Suspense>
      </nav>
    </div>
  );
}
