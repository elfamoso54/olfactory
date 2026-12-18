import Link from "next/link";

/** Adresse inconnue (hors de l'app) : page sobre aux couleurs d'Olfactory. */
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center text-foreground">
      <p className="eyebrow text-accent">Olfactory</p>
      <h1 className="mt-4 font-serif text-4xl">Page introuvable</h1>
      <p className="mt-3 text-sm text-muted">Cette page n&apos;existe pas ou plus.</p>
      <Link href="/" className="mt-8 text-[12px] uppercase tracking-[0.14em] underline underline-offset-4">
        Retour à Découvrir
      </Link>
    </main>
  );
}
