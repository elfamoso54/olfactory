# Sources de données parfum

Contrainte : gratuit, légal, sans scraping de Fragrantica.

| Source | Accès | Confiance | État dans le code |
| --- | --- | --- | --- |
| Scento | sans clé | `verified` (pyramides publiées par les maisons) | actif par défaut |
| Noteboxd | clé gratuite `nb_…`, quota journalier | `community` | actif si `NOTEBOXD_API_KEY` est défini |
| 10ML Fragrance Index | sans clé, crédit « Data: 10ML Fragrance Index » | `community` | actif, source principale (6 000+ parfums, pas de photos) |
| Fragella | 20 requêtes/mois gratuites | `predicted` possible | non branché |

## Ajouter une source

1. Créer `src/lib/catalog/providers/<nom>.ts` qui implémente `FragranceProvider` (`types.ts`).
2. L'ajouter à la liste `ALL` de `providers/index.ts`.
3. Écrire ses tests de lecture dans `providers.test.ts`.

Rien d'autre ne change : les données personnelles pointent vers l'identifiant Olfactory, jamais vers celui d'une source.

## Fonctionnement

- **Recherche** : catalogue local d'abord, puis chaque source configurée. Résultats mis en cache 24 h (`catalog.search_cache`).
- **Ouverture d'une fiche** : import dans `catalog.fragrances`, rafraîchi après 30 jours. Si la source ne répond pas, la copie locale est servie.
- **Doublons** : clé `marque|nom|concentration` normalisée. Une source plus fiable remplace ; une moins fiable complète seulement les trous.

## À vérifier avec une vraie clé

La spec OpenAPI de Noteboxd ne décrit pas les champs de réponse. La lecture est tolérante (plusieurs noms de champs acceptés) mais doit être validée sur une réponse réelle. Les formes de Scento sont tirées de sa documentation publique.

## Photos de flacons

Ordre : Open Beauty Facts (vraies photos, CC BY-SA), puis recherche d'images web (`SERPAPI_KEY` ou `BRAVE_SEARCH_API_KEY`, la photo du site de la marque passe en premier), puis Fragella (images générées par IA, signalées). Chaque photo est recadrée, convertie en WebP et copiée dans le bucket public `bottles` : elle n'expire jamais. Ta propre photo ou un lien collé sur la fiche remplace l'image.
