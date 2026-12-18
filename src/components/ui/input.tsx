import * as React from "react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "w-full rounded-xl border border-transparent bg-surface-strong/60 px-4 text-[16px] text-foreground transition-[background-color,box-shadow] placeholder:text-decorative hover:bg-surface-strong focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/25 focus-visible:border-ring";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("h-12", fieldClass, className)} {...props} />;
}
