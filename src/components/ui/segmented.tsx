import Link from "next/link";
import { cn } from "@/lib/utils";

/** Groupe de liens qui modifient un paramètre d'URL (vue, tri, filtre) : partageable et sans JavaScript. */
export function Segmented({ label, options, value, hrefFor }: { label: string; options: { value: string; label: React.ReactNode }[]; value: string; hrefFor: (v: string) => string }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-x-5 gap-y-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Link
            key={o.value}
            href={hrefFor(o.value)}
            aria-current={active ? "true" : undefined}
            scroll={false}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 text-[13px] underline-offset-[6px] transition-colors",
              active ? "text-foreground underline" : "text-muted hover:text-foreground",
            )}
          >
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}
