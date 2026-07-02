# DataShare

Plateforme de **transfert sécurisé de fichiers** (type WeTransfer) — Projet 3 du parcours
**Expert DevOps** (OpenClassrooms).

Un utilisateur connecté dépose un fichier et obtient un **lien de téléchargement unique**
(token aléatoire non prédictible), avec **expiration** (1 à 7 jours) et **mot de passe optionnel**.
Le destinataire télécharge le fichier via ce lien, **sans compte**.

---

## Sommaire
- [Stack et choix techniques](#stack-et-choix-techniques)
- [Fonctionnalités (User Stories)](#fonctionnalités-user-stories)
- [Installation](#installation)
- [Utilisation](#utilisation)
- [API & Swagger](#api--swagger)
- [Tests & qualité](#tests--qualité)
- [Structure du dépôt](#structure-du-dépôt)
- [Documentation complémentaire](#documentation-complémentaire)

## Stack et choix techniques

| Couche | Technologie | Pourquoi |
| --- | --- | --- |
| Back-end | **NestJS** (TypeScript), TypeORM | Architecture modulaire, DTO + validation, guards, Swagger natif |
| Front-end | **React 18** + Vite + React Router | Rapide, standard, CSS simple maison (pas de framework lourd) |
| Base de données | **PostgreSQL 16** | Relationnel robuste, `docker-compose` fourni |
| Stockage | **Système de fichiers local** (`uploads/`) | Noms de fichiers aléatoires (UUID), jamais le nom client |
| Tests | Jest + Supertest, Playwright, autocannon | Unitaire/intégration, E2E, charge |

> Les tests d'intégration back utilisent **sqljs** (SQLite en mémoire, 100 % JS) : ils s'exécutent
> sans PostgreSQL ni Docker, tout en gardant PostgreSQL pour le développement et la production.

## Fonctionnalités (User Stories)

- **US01 — Upload** : dépôt d'un fichier (≤ 1 Go) → lien unique. Expiration 1–7 j (défaut 7),
  mot de passe optionnel (bcrypt), extensions interdites (`.exe .bat .cmd .msi .dll .sh .ps1`).
- **US02 — Téléchargement** : page publique `/d/:token`, métadonnées avant téléchargement,
  mot de passe en POST (jamais en query), erreurs explicites (404 invalide, 410 expiré).
- **US03 — Inscription** : e-mail unique, mot de passe ≥ 8 caractères (bcrypt), JWT émis.
- **US04 — Connexion** : e-mail + mot de passe → JWT (24 h), message d'erreur unique (anti-énumération).
- **US05 — Historique** : liste des fichiers (nom, taille, dates, **état valide/expiré**), copie du lien,
  bascule pour afficher les expirés.
- **US06 — Suppression** : suppression physique + métadonnées, confirmation front, **isolation par utilisateur**.
- **US10 — Purge** : suppression automatique quotidienne des fichiers expirés (`@nestjs/schedule`).

## Installation

### Prérequis
- Node.js ≥ 20, npm
- Docker + Docker Compose (pour PostgreSQL)

### Automatique (recommandé)

```bash
# À la racine du dépôt
docker compose up -d          # PostgreSQL 16
bash scripts/deploy.sh        # .env + dépendances + seed compte démo + build front
#   (Windows : pwsh scripts/deploy.ps1)
```

Puis, dans deux terminaux :

```bash
cd backend  && npm run start:dev   # API  → http://localhost:3001/api
cd frontend && npm run dev         # App  → http://localhost:5173
```

### Manuelle

```bash
# 1. Base de données
docker compose up -d

# 2. Back-end
cd backend
cp .env.example .env               # ajuster si besoin (JWT_SECRET en prod !)
npm ci
npm run seed                       # crée demo@datashare.io / Demo1234
npm run start:dev

# 3. Front-end (autre terminal)
cd frontend
cp .env.example .env
npm ci
npm run dev
```

## Utilisation

1. Créez un compte sur `http://localhost:5173/register` (ou connectez-vous avec le compte démo).
2. Déposez un fichier, choisissez l'expiration et éventuellement un mot de passe → un **lien** est généré.
3. **Copiez le lien** et ouvrez-le dans une fenêtre privée (session anonyme) : la page `/d/:token`
   affiche les métadonnées puis permet le téléchargement.
4. Dans **Mes fichiers**, suivez l'état des liens (valide/expiré), copiez un lien ou supprimez un fichier.

Compte de démonstration : **demo@datashare.io** / **Demo1234**.

## API & Swagger

- Préfixe : `/api`
- Documentation interactive : **http://localhost:3001/api/docs**
- Schéma exporté : [`docs/openapi.json`](docs/openapi.json)

| Méthode | Route | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Inscription (JWT) |
| POST | `/api/auth/login` | Connexion (JWT 24 h) |
| POST | `/api/files` | Upload (auth) — multipart |
| GET | `/api/files` | Historique (auth) |
| DELETE | `/api/files/:id` | Suppression (auth, propriétaire) |
| GET | `/api/download/:token/info` | Métadonnées publiques |
| POST | `/api/download/:token` | Téléchargement (mot de passe en body) |

## Tests & qualité

```bash
# Back-end : unitaires + intégration + couverture
cd backend && npm run test:cov      # couverture ≈ 95 % (seuil 70 %)

# E2E (Playwright) : 3 scénarios critiques (démarre back+front automatiquement)
cd frontend && npm run test:e2e:install   # une fois
cd frontend && npm run test:e2e

# Test de charge
cd backend && node perf/load-test.js      # serveur en écoute requis
```

Détails : [TESTING.md](TESTING.md) · [SECURITY.md](SECURITY.md) · [PERF.md](PERF.md) · [MAINTENANCE.md](MAINTENANCE.md).

## Structure du dépôt

```
datashare/
├── backend/            # API NestJS (auth, files, download, tasks)
│   ├── src/            # modules, entités, DTO, guards, filtres
│   ├── test/           # tests d'intégration (Jest + Supertest)
│   └── perf/           # test de charge autocannon
├── frontend/           # application React (Vite)
│   ├── src/            # pages, composants, client API, contexte auth
│   └── e2e/            # scénarios Playwright
├── docs/               # openapi.json, captures de couverture
├── scripts/            # init-db.sql, deploy.sh, deploy.ps1
├── docker-compose.yml  # PostgreSQL 16
└── README · TESTING · SECURITY · PERF · MAINTENANCE
```

## Documentation complémentaire
- [TESTING.md](TESTING.md) — plan de tests, critères d'acceptation, couverture
- [SECURITY.md](SECURITY.md) — mesures de sécurité et analyse `npm audit`
- [PERF.md](PERF.md) — test de charge et budget de performance
- [MAINTENANCE.md](MAINTENANCE.md) — organisation, conventions, exploitation, dette technique
