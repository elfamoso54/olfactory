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
    <div className={cn("animate-rise flex flex-col items-center rounded-[28px] bg-grad-soft px-6 py-16 text-center", className)}>
      <span className="mb-6 flex size-14 items-center justify-center rounded-full bg-surface shadow-soft">
        <Icon className="size-6 text-foreground" strokeWidth={1.5} aria-hidden />
      </span>
      <h2 className="font-serif text-[1.6rem] leading-tight">{title}</h2>
      <p className="mt-3 max-w-sm text-[15px] leading-snug text-muted">{description}</p>
      {action ? <div className="mt-7">{action}</div> : null}
    </div>
  );
}
