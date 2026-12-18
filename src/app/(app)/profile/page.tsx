import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Breakdown, Stat } from "@/components/ui/stat";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { allProviders } from "@/lib/catalog/providers";
import { eur } from "@/lib/form";
import { FragranceTile } from "@/features/discover/fragrance-tile";
import { SEASONS, type Season } from "@/features/journal/constants";
import { listCollection } from "@/features/collection/queries";
import { computeCollectionStats } from "@/features/collection/stats";
import { yearRecap } from "@/features/profile/dna";
import { loadTaste } from "@/features/profile/queries";

export const metadata = { title: "Profil" };

const fmt1 = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

export default function ProfilePage() {
  const providers = allProviders();
  return (
    <>
      <PageHeader title="Profil" />
      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileData />
      </Suspense>

      <nav aria-label="Raccourcis" className="mb-12 divide-y divide-border border-y border-border">
        <Link href="/wishlist" className="flex h-14 items-center justify-between text-[15px] hover:opacity-70">
          Envies <span aria-hidden className="text-muted">→</span>
        </Link>
        <Link href="/journal/walks" className="flex h-14 items-center justify-between text-[15px] hover:opacity-70">
          Balades olfactives <span aria-hidden className="text-muted">→</span>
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
        <p className="mt-3 text-xs text-muted">Photos : Open Beauty Facts (CC BY-SA).</p>
      </section>
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div className="mb-12 grid grid-cols-2 gap-6" aria-busy="true">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-20" />
      ))}
    </div>
  );
}

async function ProfileData() {
  const [taste, collection] = await Promise.all([loadTaste(), listCollection()]);
  const { dna, recs, journal, cards } = taste;
  const stats = computeCollectionStats(collection);
  const rated = journal.filter((j) => j.overall_rating !== null);
  const average = rated.length ? rated.reduce((s, j) => s + j.overall_rating!, 0) / rated.length : null;

  const year = new Date().getFullYear();
  const recap = yearRecap(
    journal.map((j) => ({ fragranceId: j.fragrance_id, rating: j.overall_rating, testedOn: j.tested_on, season: j.season, walkId: j.walk_id })),
    collection.map((c) => c.purchased_on).filter((d): d is string => Boolean(d)),
    year,
  );

  return (
    <>
      <section className="mb-14">
        <h2 className="mb-5 section-title">En chiffres</h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
          <Stat label="Flacons" value={stats.count} />
          <Stat label="Essais" value={journal.length} />
          <Stat label="Note moyenne" value={average === null ? "—" : fmt1(average)} hint={average === null ? "Aucun essai noté" : `sur ${rated.length} essai${rated.length > 1 ? "s" : ""}`} />
          <Stat label="Valeur" value={stats.pricedCount ? eur(stats.totalValue) : "—"} hint={stats.pricedCount < stats.count ? `${stats.count - stats.pricedCount} prix non renseigné${stats.count - stats.pricedCount > 1 ? "s" : ""}` : undefined} />
        </div>
      </section>

      <section className="mb-14">
        <h2 className="mb-5 section-title">Profil olfactif</h2>
        {dna.basis === 0 ? (
          <p className="border-t border-foreground pt-4 text-[15px] leading-relaxed text-muted">
            Ajoute des flacons, des envies ou des essais notés de parfums du catalogue : ton profil se calcule à partir de leurs notes et accords publiés.
          </p>
        ) : (
          <div className="space-y-10">
            {dna.notes.length ? (
              <div className="border-t border-foreground pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Tes notes signature</p>
                <p className="mt-3 font-serif text-2xl leading-snug">
                  {dna.notes.slice(0, 6).map((n, i) => (
                    <span key={n.label}>
                      {i ? <span className="text-decorative">, </span> : null}
                      {i === 0 ? <em>{n.label}</em> : n.label}
                    </span>
                  ))}
                </p>
              </div>
            ) : null}
            {dna.accords.length ? (
              <Breakdown title="Accords dominants" unit="%" max={6} items={dna.accords.map((a) => ({ label: a.label, count: Math.round(a.score * 100) }))} />
            ) : null}
            {dna.disliked.length ? (
              <div className="border-t border-border pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Tu accroches moins à</p>
                <p className="mt-2 text-[15px]">{dna.disliked.join(", ")}</p>
              </div>
            ) : null}
            <p className="text-xs text-muted">
              Calculé sur {dna.basis} parfum{dna.basis > 1 ? "s" : ""} : flacons, envies et essais (les mauvaises notes comptent en négatif).
            </p>
          </div>
        )}
      </section>

      {stats.count ? (
        <section className="mb-14 grid gap-8 md:grid-cols-2">
          <Breakdown title="Maisons de ta collection" items={stats.byBrand} />
          <Breakdown title="Familles de ta collection" items={stats.byFamily} />
        </section>
      ) : null}

      <section className="mb-14">
        <h2 className="mb-5 section-title">Ton année {year}</h2>
        {recap.tests || recap.bottles ? (
          <>
            <div className="grid grid-cols-3 gap-x-6">
              <Stat label="Essais" value={recap.tests} />
              <Stat label="Flacons" value={recap.bottles} hint="achetés" />
              <Stat label="Balades" value={recap.walks} />
            </div>
            {recap.season ? (
              <p className="mt-6 text-[15px]">
                Saison la plus testée : <em className="font-serif">{SEASONS[recap.season as Season] ?? recap.season}</em>
              </p>
            ) : null}
            {recap.best.length ? (
              <ol className="mt-6 divide-y divide-border border-y border-border">
                {recap.best.map((b, i) => {
                  const c = cards.get(b.fragranceId!);
                  if (!c) return null;
                  return (
                    <li key={`${b.fragranceId}-${i}`}>
                      <Link href={`/fragrance/${c.slug}`} className="flex min-h-14 items-center gap-4 py-2 hover:opacity-70">
                        <span className="tabular w-4 text-sm text-muted">{i + 1}</span>
                        <span className="flex-1">
                          <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{c.brand}</span>
                          <span className="font-serif text-[17px]">{c.name}</span>
                        </span>
                        <span className="tabular font-serif text-xl">{fmt1(b.rating!)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            ) : null}
          </>
        ) : (
          <p className="border-t border-foreground pt-4 text-[15px] text-muted">Aucun essai ni achat daté cette année.</p>
        )}
      </section>

      <section className="mb-14">
        <h2 className="mb-5 section-title">À découvrir pour toi</h2>
        {recs.length ? (
          <>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {recs.map((r) => (
                <li key={r.id}>
                  <FragranceTile href={`/fragrance/${r.card.slug}`} name={r.card.name} brand={r.card.brand} meta={r.because.length ? `Pour : ${r.because.join(", ")}` : null} imageUrl={r.card.imageUrl} />
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs text-muted">Choisis parmi les fiches déjà présentes dans ton catalogue, selon les notes et accords que tu aimes.</p>
          </>
        ) : (
          <p className="border-t border-foreground pt-4 text-[15px] text-muted">
            Les suggestions apparaissent quand ton profil olfactif existe et que ton catalogue contient d&apos;autres fiches proches.
          </p>
        )}
      </section>
    </>
  );
}
