import { Search } from "lucide-react";

export function SearchBar({ defaultValue = "", autoFocus = false }: { defaultValue?: string; autoFocus?: boolean }) {
  return (
    <form action="/search" role="search" className="relative">
      <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" strokeWidth={1.5} aria-hidden />
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        minLength={2}
        required
        placeholder="Parfum, marque, note…"
        aria-label="Rechercher un parfum"
        className="h-14 w-full rounded-full border border-border bg-surface pl-12 pr-5 text-base placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </form>
  );
}
