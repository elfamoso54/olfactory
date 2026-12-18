import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function SearchBar({ defaultValue = "", autoFocus = false, className }: { defaultValue?: string; autoFocus?: boolean; className?: string }) {
  return (
    <form action="/search" role="search" className={cn("group relative", className)}>
      <Search className="pointer-events-none absolute left-5 top-1/2 size-[18px] -translate-y-1/2 text-muted transition-colors group-focus-within:text-accent" strokeWidth={1.5} aria-hidden />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        minLength={2}
        required
        enterKeyHint="search"
        placeholder="Un parfum, une maison, une note…"
        aria-label="Rechercher un parfum"
        className="h-14 w-full rounded-full border border-border-strong bg-surface pl-13 pr-5 text-base shadow-[0_1px_0_rgb(var(--shadow)/0.04)] transition-[border-color,box-shadow] placeholder:text-decorative focus-visible:border-accent focus-visible:shadow-[0_0_0_4px_rgb(113_61_67/0.08)] focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
    </form>
  );
}
