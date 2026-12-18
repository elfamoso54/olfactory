import Link from "next/link";
import { cn } from "@/lib/utils";

/** Puces de filtre liées à un paramètre d'URL (vue, tri, filtre) : partageables et sans JavaScript. */
export function Segmented({ label, options, value, hrefFor, className }: { label: string; options: { value: string; label: React.ReactNode }[]; value: string; hrefFor: (v: string) => string; className?: string }) {
  return (
    <nav aria-label={label} className={cn("scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Link
            key={o.value}
            href={hrefFor(o.value)}
            aria-current={active ? "true" : undefined}
            scroll={false}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] transition-colors duration-200",
              active ? "border-foreground bg-foreground text-background" : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground",
            )}
          >
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}
