import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { BottomLinks, SidebarLinks } from "./nav-lists";
import { ActiveBottomLinks, ActiveSidebarLinks } from "./active-nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:pl-60">
      {/* Barre latérale — ordinateur */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-border bg-background px-5 py-8 md:flex">
        <Link href="/" className="mb-1 font-serif text-2xl font-semibold tracking-[0.12em]">
          OLFACTORY
        </Link>
        <p className="mb-8 text-xs text-muted">Discover. Collect. Experience.</p>
        <Link
          href="/journal/new"
          className="mb-8 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
        >
          <Plus className="size-4" aria-hidden />
          Nouvelle découverte
        </Link>
        <Suspense fallback={<SidebarLinks pathname="" />}>
          <ActiveSidebarLinks />
        </Suspense>
        <div className="mt-auto">
          <ThemeToggle />
        </div>
      </aside>

      <main className="mx-auto w-full max-w-5xl px-5 pb-32 pt-8 md:px-10 md:pb-16 md:pt-12">{children}</main>

      {/* Barre inférieure — mobile */}
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
      >
        <Suspense fallback={<BottomLinks pathname="" />}>
          <ActiveBottomLinks />
        </Suspense>
      </nav>
    </div>
  );
}
