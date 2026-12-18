import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { createClient } from "@/lib/supabase/server";
import { allProviders } from "@/lib/catalog/providers";
import Link from "next/link";
import { Suspense } from "react";

export const metadata = { title: "Profil" };

async function Email() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return <p className="-mt-6 mb-8 text-sm text-muted">{(data?.claims?.email as string | undefined) ?? ""}</p>;
}

export default function ProfilePage() {
  const providers = allProviders();

  return (
    <>
      <PageHeader title="Profil" />
      <Suspense fallback={<p className="-mt-6 mb-8 h-5" />}>
        <Email />
      </Suspense>

      <section className="mb-12">
        <h2 className="mb-3 section-title">Profil olfactif</h2>
        <p className="border-t border-foreground pt-4 text-[15px] leading-relaxed text-muted">
          Tes statistiques, ton ADN olfactif et ton récap annuel apparaîtront ici après tes premiers essais notés.
        </p>
      </section>

      <nav aria-label="Raccourcis" className="mb-12 divide-y divide-border border-y border-border">
        <Link href="/wishlist" className="flex h-14 items-center justify-between text-[15px] hover:opacity-70">
          Envies <span aria-hidden className="text-muted">→</span>
        </Link>
        <div className="flex h-14 items-center [&>button]:px-0 [&>button]:text-[15px] [&>button]:text-foreground">
          <ThemeToggle />
        </div>
      </nav>

      <section className="mb-12">
        <h2 className="mb-3 section-title">Sources de données</h2>
        <ul className="divide-y divide-border border-y border-border text-[15px]">
          {providers.map((p) => (
            <li key={p.id} className="flex h-12 items-center justify-between">
              <span>{p.label}</span>
              <span className={p.configured ? "text-foreground" : "text-muted"}>{p.configured ? "Active" : "Clé non configurée"}</span>
            </li>
          ))}
        </ul>
      </section>

      <form action="/auth/signout" method="post">
        <Button type="submit" variant="secondary">Se déconnecter</Button>
      </form>
    </>
  );
}
