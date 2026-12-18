# Mise en service (gratuite)

Compter 15 minutes. Tout se fait dans le navigateur.

## 1. Supabase (base de données)

1. Créer un compte sur supabase.com, puis **New project** : région *West EU (Paris)* ou *Central EU*, plan **Free**.
2. **SQL Editor** > New query > coller le contenu de `supabase/migrations/20261218000000_init.sql` > **Run**.
3. **Project Settings > Data API > Exposed schemas** : ajouter `catalog` et `user_data`, enregistrer.
4. **Authentication > Emails > Magic Link** : vérifier que le modèle contient `{{ .Token }}` (le code à 6 chiffres que l'app demande). Sinon, ajouter par exemple : `Ton code Olfactory : {{ .Token }}`.
5. **Project Settings > API Keys** : noter l'URL du projet, la clé *publishable* et la clé *secret / service_role*.

## 2. Variables d'environnement

Dans `.env.local` (local) et dans Vercel (production) :

| Variable | Valeur |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | clé publishable |
| `SUPABASE_SECRET_KEY` (ou `SUPABASE_SERVICE_ROLE_KEY`) | clé secret (serveur uniquement) |
| `ALLOWED_EMAILS` | ton adresse e-mail (bloque toute autre inscription) |
| `NOTEBOXD_API_KEY` | optionnel |
| `SERPAPI_KEY` | recommandé : vraies photos de flacons automatiques (Google Images, 250/mois gratuits) |
| `BRAVE_SEARCH_API_KEY` | alternative à SerpApi |
| `FRAGELLA_API_KEY` | optionnel : images générées par IA, ~20/mois |

## 3. Vercel (hébergement)

1. vercel.com > se connecter avec GitHub > **Add New > Project** > importer `olfactory`.
2. Coller les variables ci-dessus > **Deploy**.
3. Ouvrir l'URL sur l'iPhone dans Safari > Partager > **Sur l'écran d'accueil**.

## 4. Sauvegarde nocturne (recommandé)

Supabase gratuit ne fait pas de sauvegarde et met en pause un projet inactif 7 jours.

1. Supabase > **Connect** > copier la chaîne *Session pooler* (avec le mot de passe de la base).
2. GitHub > dépôt > **Settings > Secrets and variables > Actions** > `SUPABASE_DB_URL` = cette chaîne.

Le workflow « Sauvegarde nocturne » exporte alors la base chaque nuit (fichiers conservés 30 jours).
