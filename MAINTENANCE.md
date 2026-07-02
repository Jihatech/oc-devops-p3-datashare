# Maintenance — DataShare

## 1. Organisation du code

```
backend/src/
├── auth/        # inscription, connexion, stratégie & guard JWT, anti-énumération
├── users/       # entité User + accès données
├── files/       # upload, historique, suppression, règles (Multer, extensions, taille)
├── download/    # métadonnées publiques + téléchargement protégé
├── tasks/       # purge automatique (cron)
├── common/      # filtre d'exception, throttler, transformers, helpers
├── config/      # configuration TypeORM (Postgres / sqljs)
└── main.ts      # bootstrap, sécurité, Swagger

frontend/src/
├── api/         # client HTTP (fetch) typé
├── auth/        # contexte d'authentification (JWT en localStorage)
├── components/  # Layout, ProtectedRoute, Alert
├── pages/       # Login, Register, Home (upload+historique), Download
└── utils/       # formatage, règles fichiers côté client
```

Chaque module NestJS regroupe entité / DTO / service / contrôleur. La logique métier est dans les
**services** ; les contrôleurs restent minces ; la validation est **déclarative** (class-validator).

## 2. Conventions

- **Commits** : Conventional Commits en français (`feat(back): …`, `test(e2e): …`, `docs: …`).
- **Langage** : TypeScript strict côté front ; DTO validés côté back.
- **API** : préfixe `/api`, codes HTTP explicites, erreurs normalisées (jamais de stack trace).
- **Nommage** : entités au singulier (`User`, `FileEntity`), tables au pluriel (`users`, `files`).
- **Secrets** : jamais commités ; `.env.example` documente les variables.

## 3. Mise à jour des dépendances

| Fréquence | Action | Risque |
| --- | --- | --- |
| Mensuelle | `npm outdated` + `npm audit` (back & front) | faible |
| Mensuelle | `npm audit fix` (correctifs **semver-compatibles**) puis `npm test` / `npm run test:e2e` | faible |
| Trimestrielle | Montées **mineures** des frameworks (NestJS, React, Vite) | modéré — vérifier la CI |
| Au cas par cas | Montées **majeures** (`audit fix --force`, NestJS N→N+1) sur une branche dédiée | élevé — tests complets requis |

Toujours **rejouer la suite de tests** (unitaire + E2E) après une mise à jour avant de merger.

## 4. Tâches d'exploitation

- **Purge des fichiers expirés** : automatique tous les jours à 03:00 (`@nestjs/schedule`).
  Déclenchable manuellement en appelant `PurgeService.purgeExpired()` (ex. script d'admin).
- **Sauvegarde** :
  - Base : `pg_dump` planifié (métadonnées).
  - Fichiers : sauvegarde du dossier `uploads/` (les données réelles).
  - ⚠️ Sauvegarder base **et** fichiers de façon cohérente (un fichier sans métadonnée est inexploitable).
- **Surveillance disque** : `uploads/` est borné par la purge ; surveiller l'espace libre et l'alerte à 80 %.
- **Rotation du secret JWT** : invalide les sessions en cours — planifier hors heures de pointe.

## 5. Dette technique et plan

| Élément | Décision MVP | Plan |
| --- | --- | --- |
| `synchronize: true` (TypeORM) | Accepté pour le MVP | Introduire des **migrations** avant la prod |
| Vulnérabilités `npm audit` (dev/outillage) | Documentées, non bloquantes | `npm audit fix` mensuel ; montées majeures planifiées |
| Fichiers partiels si upload interrompu à la limite de taille | Rare, sans impact fonctionnel | Nettoyage par la purge / tâche de balayage des orphelins |
| Stockage local | Suffisant pour le MVP | Abstraire vers un stockage objet (S3) si mise à l'échelle |
| Rate limiting en mémoire | OK mono-instance | Backend Redis si scale horizontal |
| Pas d'e-mail de confirmation (conforme specs) | Volontaire | À ajouter si le périmètre évolue |

## 6. Démarrage rapide (rappel)
```bash
docker compose up -d          # PostgreSQL
bash scripts/deploy.sh        # setup + seed + build   (Windows: pwsh scripts/deploy.ps1)
cd backend && npm run start:dev
cd frontend && npm run dev
```
