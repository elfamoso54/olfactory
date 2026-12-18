import { Suspense } from "react";
import Link from "next/link";
import { Heart, Search, UserRound } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";
import { BottomLinks, TopLinks } from "./nav-lists";
import { ActiveBottomLinks, ActiveTopLinks } from "./active-nav";

function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={cn("whitespace-nowrap font-serif text-[1.35rem] tracking-[0.28em]", className)} aria-label="Olfactory, accueil">
      OLFACTORY
    </Link>
  );
}

const iconBtn = "flex size-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface-muted";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      {/* En-tête — ordinateur */}
      <header className="sticky top-0 z-40 hidden border-b border-border bg-background/85 backdrop-blur-md md:block">
        <div className="mx-auto grid h-[72px] max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-8 lg:px-10">
          <nav aria-label="Navigation principale">
            <Suspense fallback={<TopLinks pathname="" />}>
              <ActiveTopLinks />
            </Suspense>
          </nav>
          <Wordmark className="px-6 text-[1.1rem] lg:text-[1.3rem]" />
          <div className="flex items-center justify-end gap-1">
            <Link href="/search" className={iconBtn} aria-label="Rechercher">
              <Search className="size-[19px]" strokeWidth={1.4} />
            </Link>
            <div className="[&>button]:size-10 [&>button]:justify-center [&>button]:rounded-full [&>button]:p-0 [&>button]:text-foreground [&>button:hover]:bg-surface-muted [&>button>span]:sr-only">
              <ThemeToggle />
            </div>
            <Link href="/profile" className={iconBtn} aria-label="Profil">
              <UserRound className="size-[19px]" strokeWidth={1.4} />
            </Link>
            <Link
              href="/journal/new"
              className="ml-3 hidden h-10 items-center whitespace-nowrap rounded-[2px] bg-accent px-5 text-[11px] lg:inline-flex font-semibold uppercase tracking-[0.14em] text-accent-foreground transition hover:brightness-110"
            >
              Noter un essai
            </Link>
          </div>
        </div>
      </header>

      {/* En-tête — mobile */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md md:hidden">
        <div className="flex h-14 items-center justify-between px-3">
          <Link href="/wishlist" className={iconBtn} aria-label="Envies">
            <Heart className="size-[20px]" strokeWidth={1.4} />
          </Link>
          <Wordmark className="text-[1.05rem]" />
          <Link href="/search" className={iconBtn} aria-label="Rechercher">
            <Search className="size-[20px]" strokeWidth={1.4} />
          </Link>
        </div>
      </header>

      <main className="animate-page mx-auto w-full max-w-6xl px-5 pb-32 pt-7 md:px-10 md:pb-20 md:pt-12">{children}</main>

      {/* Barre d'onglets — mobile */}
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <Suspense fallback={<BottomLinks pathname="" />}>
          <ActiveBottomLinks />
        </Suspense>
      </nav>
    </div>
  );
}
