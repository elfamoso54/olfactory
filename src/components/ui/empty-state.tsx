import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("animate-rise flex flex-col items-center rounded-[2px] bg-surface-muted px-6 py-16 text-center", className)}>
      <span className="mb-6 flex size-14 items-center justify-center rounded-full border border-border-strong">
        <Icon className="size-6 text-accent" strokeWidth={1.25} aria-hidden />
      </span>
      <h2 className="font-serif text-[1.75rem] leading-tight">{title}</h2>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      {action ? <div className="mt-7">{action}</div> : null}
    </div>
  );
}
