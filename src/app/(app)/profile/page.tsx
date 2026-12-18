import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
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
      <PageHeader eyebrow="My Profile" title="Profil" />
      <Suspense fallback={<p className="-mt-6 mb-8 h-5" />}>
        <Email />
      </Suspense>

      <Card className="mb-6 p-5">
        <h2 className="mb-1 font-serif text-xl font-semibold">Profil olfactif</h2>
        <p className="text-sm text-muted">
          Statistiques, Fragrance DNA et récapitulatif annuel apparaîtront ici dès que tu auras noté des découvertes (étape 4).
        </p>
      </Card>

      <Card className="mb-6 divide-y divide-border">
        <Link href="/wishlist" className="flex items-center justify-between p-5 text-sm hover:bg-surface-muted/50">
          Wishlist <span aria-hidden className="text-muted">→</span>
        </Link>
        <div className="p-2">
          <ThemeToggle />
        </div>
      </Card>

      <Card className="mb-6 p-5">
        <h2 className="mb-3 font-serif text-xl font-semibold">Sources de données</h2>
        <ul className="space-y-2 text-sm">
          {providers.map((p) => (
            <li key={p.id} className="flex justify-between">
              <span>{p.label}</span>
              <span className={p.configured ? "text-foreground" : "text-muted"}>{p.configured ? "Active" : "Clé non configurée"}</span>
            </li>
          ))}
        </ul>
      </Card>

      <form action="/auth/signout" method="post">
        <Button type="submit" variant="secondary">Se déconnecter</Button>
      </form>
    </>
  );
}
