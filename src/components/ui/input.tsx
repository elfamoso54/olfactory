import * as React from "react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "w-full rounded-[2px] border border-border bg-surface px-4 text-base text-foreground shadow-[inset_0_1px_0_rgb(var(--shadow)/0.03)] transition-colors placeholder:text-decorative hover:border-border-strong focus-visible:border-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/10 sm:text-sm";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("h-12", fieldClass, className)} {...props} />;
}
