import Link from "next/link";
import { cn } from "@/lib/utils";

/** Groupe de liens qui modifient un paramètre d'URL (vue, tri, filtre) : partageable et sans JavaScript. */
export function Segmented({ label, options, value, hrefFor }: { label: string; options: { value: string; label: React.ReactNode }[]; value: string; hrefFor: (v: string) => string }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Link
            key={o.value}
            href={hrefFor(o.value)}
            aria-current={active ? "true" : undefined}
            scroll={false}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors",
              active ? "border-foreground bg-foreground text-background" : "border-border text-muted hover:text-foreground",
            )}
          >
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}
