# DataShare

Plateforme de **transfert sécurisé de fichiers** (type WeTransfer) — Projet 3 du parcours
**Expert DevOps** (OpenClassrooms).

Un utilisateur connecté dépose un fichier et obtient un **lien de téléchargement unique**
(token aléatoire non prédictible), avec **expiration** (1 à 7 jours) et **mot de passe optionnel**.
Le destinataire télécharge le fichier via ce lien, sans compte.

## Stack

| Couche | Technologie |
| --- | --- |
| Back-end | NestJS (TypeScript), TypeORM |
| Front-end | React 18 + Vite + React Router |
| Base de données | PostgreSQL 16 |
| Stockage | Système de fichiers local (`uploads/`, noms UUID) |
| Tests | Jest + Supertest (back), Playwright (E2E), k6 (perf) |

## Structure du dépôt

```
datashare/
├── backend/            # API NestJS
├── frontend/           # application React
├── docs/               # OpenAPI, captures, documentation
├── scripts/            # init-db.sql, déploiement
├── docker-compose.yml  # PostgreSQL 16 (dev)
├── TESTING.md · SECURITY.md · PERF.md · MAINTENANCE.md
└── README.md
```

> Documentation détaillée (installation, utilisation, tests, Swagger) complétée au fil du développement.
