import Image from "next/image";
import { FlaskRound } from "lucide-react";
import { cn } from "@/lib/utils";

/** Photo du flacon, ou visuel neutre si aucune source n'en fournit (jamais d'image inventée). */
export function BottleImage({ src, alt, className, sizes = "200px" }: { src: string | null; alt: string; className?: string; sizes?: string }) {
  return (
    <div className={cn("relative flex aspect-[4/5] items-center justify-center overflow-hidden bg-[#f6f6f4] dark:bg-surface-muted", className)}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} className="object-contain p-5 mix-blend-multiply dark:mix-blend-normal" unoptimized />
      ) : (
        <FlaskRound className="size-10 text-decorative" strokeWidth={1} aria-label="Photo non disponible" />
      )}
    </div>
  );
}
