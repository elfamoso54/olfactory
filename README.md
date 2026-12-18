# Olfactory

*Discover. Collect. Experience.* Application personnelle de découverte et de gestion de parfums.

Conception complète (choix, schéma, design system) : document « Olfactory — Étape 1 ».

## Stack (100 % gratuite)

| Couche | Choix |
| --- | --- |
| App | Next.js 16 (App Router, Cache Components), TypeScript strict |
| UI | Tailwind CSS 4, composants maison au format shadcn/ui, lucide-react |
| Données | Supabase gratuit : PostgreSQL + Auth (code par e-mail) + Storage |
| Catalogue | Scento (sans clé) + Noteboxd (compte gratuit, optionnel) |
| Mobile | PWA installable sur iPhone (aucun compte Apple requis) |
| Hébergement | Vercel Hobby |
| Qualité | Vitest, ESLint, tests RLS sur PostgreSQL en CI |

## Démarrer

```bash
pnpm install
cp .env.example .env.local   # puis remplir (voir docs/setup.md)
pnpm dev
```

Sans Supabase configuré, l'app affiche une page « Base de données non reliée ».

## Scripts

| Commande | Rôle |
| --- | --- |
| `pnpm dev` | serveur de développement |
| `pnpm test` | tests unitaires (normalisation, fusion, lecture des API) |
| `pnpm typecheck` / `pnpm lint` | vérifications |
| `pnpm build` | build de production |

Tests base de données (PostgreSQL local) : voir `supabase/tests/`.

## Organisation

```
src/app/             pages et routes (interface uniquement)
src/components/      design system et coque de navigation
src/features/        un dossier par espace (discover, collection, wishlist, journal, walks)
src/lib/catalog/     service catalogue + providers/ (un fichier par source)
src/lib/supabase/    clients Supabase (session utilisateur, admin catalogue, proxy)
supabase/migrations/ schéma SQL + RLS
docs/                installation, sources de données
```

## Règles

- Les données personnelles (`user_data`) sont protégées par RLS ; le catalogue (`catalog`) est en lecture seule pour les utilisateurs.
- Les clés secrètes ne sont lues que côté serveur.
- Une donnée absente s'affiche « Non renseigné » : jamais d'invention.
