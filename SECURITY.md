# Sécurité — DataShare

## 1. Mesures mises en œuvre

| Domaine | Mesure |
| --- | --- |
| Mots de passe | Hachage **bcrypt** (10 rounds), jamais stockés ni renvoyés en clair |
| Authentification | **JWT** Bearer (HS256), expiration 24 h, guard sur les routes protégées |
| Anti-énumération | Message de connexion **identique** (e-mail inconnu = mot de passe erroné) + comparaison bcrypt factice pour égaliser le temps de réponse |
| Tokens de lien | **256 bits** d'entropie (`crypto.randomBytes(32)`, base64url) — non prédictibles (≥ 128 bits requis) |
| Mot de passe de fichier | Optionnel, **bcrypt**, transmis en **POST** (jamais en query string) |
| Validation d'entrée | **class-validator** sur tous les DTO (`whitelist` + `forbidNonWhitelisted`), validation serveur systématique |
| Extensions interdites | `.exe .bat .cmd .msi .dll .sh .ps1` — vérifiées **côté client ET serveur** (Multer `fileFilter`) |
| Taille max | **1 Go** (limite Multer + garde-fou applicatif → 413) |
| Isolation | Toute opération fichier filtrée par `ownerId` ; accès/suppression d'un fichier tiers → **404** |
| En-têtes HTTP | **helmet** |
| CORS | Restreint à l'origine du front (`FRONTEND_ORIGIN`) |
| Rate limiting | **@nestjs/throttler** sur l'authentification (10/min) et le téléchargement (60/min) |
| Injection SQL | Requêtes **paramétrées** via TypeORM (aucune requête concaténée) |
| Fuite d'erreurs | Filtre d'exception global : **aucune stack trace** renvoyée au client |
| Secrets | Via `.env` (gitignoré), `.env.example` fourni, `JWT_SECRET` à générer en production |
| Stockage | Fichiers renommés en **UUID** sur le disque (le nom client n'est jamais utilisé comme chemin) |

## 2. Résultat `npm audit`

Exécuté le jour de la livraison (`npm audit` sur `backend/` et `frontend/`) :

| Projet | Critique | Élevée | Modérée | Faible | Total |
| --- | --- | --- | --- | --- | --- |
| backend | 0 | 7 | 18 | 3 | 28 |
| frontend | 0 | 1 | 1 | 0 | 2 |

## 3. Analyse et décisions

- **Aucune vulnérabilité critique.**
- **Front-end** : les 2 alertes (`vite` élevée, `esbuild` modérée) concernent des **outils de build de
  développement**. Ils ne sont **pas embarqués** dans le bundle de production (assets statiques). ⇒ **aucun
  risque à l'exécution**. Correction possible via une montée majeure de Vite, différée pour ne pas
  déstabiliser le MVP ; à traiter à la prochaine itération.
- **Back-end** : la grande majorité des alertes provient de la **chaîne d'outillage** (`@nestjs/cli`,
  `@angular-devkit/*`, `@nestjs/schematics`) et de dépendances **transitives de développement**
  (`autocannon`, `glob`). Elles ne sont **pas exposées à l'exécution** de l'API.
- Les alertes touchant des paquets **runtime** (`express`, `body-parser`, `ajv`) sont de sévérité
  **modérée** et correspondent à des cas limites ; elles sont couvertes par les versions tirées par
  NestJS 10 et se corrigent par `npm audit fix` (semver-compatible) lors des mises à jour de routine.

**Décision** : ne pas appliquer `npm audit fix --force` (montées majeures cassantes) sur ce MVP ;
planifier les correctifs non cassants (`npm audit fix`) dans le cycle de maintenance mensuel
(voir [MAINTENANCE.md](MAINTENANCE.md)). Le risque résiduel est **faible** car les paquets concernés
sont majoritairement du dev/outillage, non déployés en production.

## 4. Pistes d'amélioration (hors périmètre MVP)
- Antivirus/scan de contenu à l'upload.
- Rotation des secrets et stockage chiffré au repos.
- Rate limiting distribué (Redis) en cas de scale horizontal.
- En-tête `Content-Security-Policy` renforcé côté front.
