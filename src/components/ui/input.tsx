import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-12 w-full border border-border bg-transparent px-4 text-base text-foreground placeholder:text-muted focus-visible:border-foreground focus-visible:outline-none sm:text-sm",
        className,
      )}
      {...props}
    />
  );
}
