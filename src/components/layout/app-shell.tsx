import { Suspense } from "react";
import Link from "next/link";
import { Heart, Search, UserRound } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/utils";
import { BottomLinks, TopLinks } from "./nav-lists";
import { ActiveBottomLinks, ActiveTopLinks } from "./active-nav";

function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={cn("whitespace-nowrap font-serif text-[1.2rem] tracking-[-0.03em]", className)} aria-label="Olfactory, accueil">
      Olfactory<span className="text-gradient">.</span>
    </Link>
  );
}

const iconBtn = "flex size-10 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-surface-strong/60 hover:text-foreground";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      {/* En-tête — ordinateur */}
      <header className="glass sticky top-0 z-40 hidden border-b border-border/60 md:block">
        <div className="mx-auto grid h-[56px] max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-8 lg:px-10">
          <nav aria-label="Navigation principale">
            <Suspense fallback={<TopLinks pathname="" />}>
              <ActiveTopLinks />
            </Suspense>
          </nav>
          <Wordmark className="px-6 text-[1.15rem]" />
          <div className="flex items-center justify-end gap-1">
            <Link href="/search" className={iconBtn} aria-label="Rechercher">
              <Search className="size-[19px]" strokeWidth={1.4} />
            </Link>
            <div className="[&>button]:size-10 [&>button]:justify-center [&>button]:rounded-full [&>button]:p-0 [&>button]:text-foreground [&>button:hover]:bg-surface-strong/60 [&>button>span]:sr-only">
              <ThemeToggle />
            </div>
            <Link href="/profile" className={iconBtn} aria-label="Profil">
              <UserRound className="size-[19px]" strokeWidth={1.4} />
            </Link>
            <Link
              href="/journal/new"
              className="ml-3 hidden h-8 items-center whitespace-nowrap rounded-full bg-foreground px-4 text-[13px] font-medium text-background transition hover:opacity-85 lg:inline-flex"
            >
              Noter un essai
            </Link>
          </div>
        </div>
      </header>

      {/* En-tête — mobile */}
      <header className="glass sticky top-0 z-40 border-b border-border/60 pt-[env(safe-area-inset-top)] md:hidden">
        <div className="flex h-12 items-center justify-between px-3">
          <Link href="/wishlist" className={iconBtn} aria-label="Envies">
            <Heart className="size-[20px]" strokeWidth={1.4} />
          </Link>
          <Wordmark className="text-[1.1rem]" />
          <Link href="/search" className={iconBtn} aria-label="Rechercher">
            <Search className="size-[20px]" strokeWidth={1.4} />
          </Link>
        </div>
      </header>

      <main className="animate-page mx-auto w-full max-w-6xl px-5 pb-32 pt-7 md:px-10 md:pb-20 md:pt-12">{children}</main>

      {/* Barre d'onglets — mobile */}
      <nav
        aria-label="Navigation principale"
        className="glass fixed inset-x-0 bottom-0 z-40 border-t border-border/60 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <Suspense fallback={<BottomLinks pathname="" />}>
          <ActiveBottomLinks />
        </Suspense>
      </nav>
    </div>
  );
}
