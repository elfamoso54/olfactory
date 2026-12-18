import { Search } from "lucide-react";

export function SearchBar({ defaultValue = "", autoFocus = false }: { defaultValue?: string; autoFocus?: boolean }) {
  return (
    <form action="/search" role="search" className="relative">
      <Search className="pointer-events-none absolute left-0 top-1/2 size-[18px] -translate-y-1/2 text-muted" strokeWidth={1.5} aria-hidden />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        minLength={2}
        required
        placeholder="Un parfum, une maison, une note"
        aria-label="Rechercher un parfum"
        className="h-14 w-full border-b border-foreground bg-transparent pl-8 pr-2 text-base placeholder:text-muted focus-visible:border-b-2 focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
    </form>
  );
}
