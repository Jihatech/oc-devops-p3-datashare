# Compte rendu technique — DataShare

> Document de synthèse destiné à alimenter la **documentation technique** du projet
> (schéma d'architecture, justification des choix, dossier de conception).
> Projet 3 — parcours Expert DevOps (OpenClassrooms).

---

## 1. Vue d'ensemble

**DataShare** est une plateforme de **transfert sécurisé de fichiers** (type WeTransfer).
Un utilisateur authentifié dépose un fichier et obtient un **lien de téléchargement unique**
(token aléatoire non prédictible), avec **expiration** (1 à 7 jours) et **mot de passe optionnel**.
Un destinataire télécharge le fichier via ce lien, **sans compte**.

- **Architecture** : application **full-stack découplée** — SPA React ↔ API REST NestJS ↔ PostgreSQL, stockage fichiers sur système de fichiers local.
- **Monorepo** : `backend/`, `frontend/`, `docs/`, `scripts/`.
- **Communication** : HTTP/JSON sous préfixe `/api`, authentification **JWT Bearer**.

### 1.1 Schéma de composants (pour le diagramme d'architecture)

```
┌───────────────────────────┐        HTTPS / JSON         ┌────────────────────────────────────┐
│   Navigateur (client)     │  ───────────────────────►   │        API NestJS (port 3001)        │
│                           │      Authorization: Bearer  │             préfixe /api             │
│  React 18 + Vite          │  ◄───────────────────────   │                                      │
│  React Router (SPA)       │                             │  Middleware : Helmet, CORS,          │
│  - Landing / Upload       │                             │               ValidationPipe,        │
│  - Mes fichiers           │                             │               Throttler (rate limit) │
│  - Téléchargement /d/:t   │                             │  ┌───────── Modules ─────────────┐   │
│  Contexte Auth (JWT       │                             │  │ Auth   (register/login, JWT)  │   │
│   en localStorage)        │                             │  │ Files  (upload/list/delete)   │   │
└───────────┬───────────────┘                             │  │ Download (info public + DL)   │   │
            │ proxy Vite /api → :3001 (dev)               │  │ Tasks  (purge cron)           │   │
            │                                             │  └──────────────┬────────────────┘   │
            │                                             │        TypeORM  │ (requêtes           │
            │                                             │                 │  paramétrées)       │
            ▼                                             │                 ▼                     │
   (téléchargement de fichier                            │      ┌──────────────────────┐         │
    en flux : POST /api/download/:token)                 │      │  PostgreSQL 16        │         │
                                                         │      │  tables users, files  │         │
                                                         │      └──────────────────────┘         │
                                                         │                 ▲                     │
                                                         │                 │ métadonnées         │
                                                         │      ┌──────────┴───────────┐         │
                                                         │      │  Stockage fichiers    │         │
                                                         │      │  uploads/ (noms UUID) │         │
                                                         │      └──────────────────────┘         │
                                                         └──────────────────────────────────────┘
```

**Séparation métadonnées / contenu** : la base stocke les **métadonnées** (nom d'origine, token,
expiration, hash du mot de passe, propriétaire…) ; le **contenu binaire** est écrit sur disque
sous un **nom UUID** (jamais le nom client). Les deux sont liés par le champ `storedName`.

---

## 2. Stack technique et justification des choix

| Couche | Choix | Justification |
| --- | --- | --- |
| Back-end | **NestJS** (TypeScript) | Imposé par les specs. Architecture modulaire (modules/services/contrôleurs), **injection de dépendances**, DTO + validation déclarative, **Swagger natif**, guards de sécurité intégrés. |
| ORM | **TypeORM** | Entités décorées, **requêtes paramétrées** (anti-injection SQL), portable entre SGBD. |
| Base | **PostgreSQL 16** | Imposé. Relationnel robuste, contraintes d'unicité (email, token), fourni via `docker-compose`. |
| Front-end | **React 18 + Vite** | Imposé. Vite = démarrage/HMR rapides, build léger. **CSS maison** (aucun framework CSS lourd) → budget de perf maîtrisé. |
| Routing | **React Router 6** | SPA, routes publiques/protégées (`ProtectedRoute`). |
| Auth | **JWT** (HS256) | Sans état (stateless), stocké en `localStorage`, transmis en `Authorization: Bearer`. |
| Hash | **bcryptjs** | Algorithme bcrypt (salage + coût), **100 % JS** → pas de compilation native (robuste sur Windows/Node 25). |
| Stockage | **Système de fichiers** (`uploads/`) | Imposé. Écriture en flux via Multer (`diskStorage`), nom UUID. |
| Tests | **Jest + Supertest**, **Playwright**, **autocannon** | Unitaire/intégration, E2E navigateur, charge. |
| BDD de test | **sql.js (sqljs)** | SQLite en mémoire **100 % JS** : tests rapides sans Docker, PostgreSQL conservé pour dev/prod. |

### Décisions d'ingénierie notables
- **Zéro dépendance native** (`bcryptjs`, `pg` pur JS, `sql.js`) → build/tests fiables sur Node 25 / Windows / CI, sans toolchain C++.
- **Bascule de driver par configuration** (`DB_DRIVER=postgres|sqljs`) : le **même code** tourne sur PostgreSQL (dev/prod) et SQLite en mémoire (tests). Aucune logique conditionnelle dans le métier.
- **Dates stockées en epoch millis (`bigint`)** via un *ValueTransformer* TypeORM → schéma **identique** PostgreSQL/SQLite (évite les divergences de type `timestamp`/`datetime`).
- `synchronize: true` (TypeORM) assumé pour le MVP ; **migrations** prévues avant la production (voir dette technique).

---

## 3. Back-end — architecture détaillée

### 3.1 Modules NestJS

| Module | Responsabilité | Points clés |
| --- | --- | --- |
| **AuthModule** | Inscription, connexion | `AuthService` (bcrypt + JWT), `JwtStrategy` (passport-jwt), `JwtAuthGuard`, DTO `RegisterDto`/`LoginDto`. **Anti-énumération** : message unique + comparaison bcrypt factice pour égaliser le temps de réponse. |
| **UsersModule** | Accès aux utilisateurs | `UsersService` (findByEmail/findById/create), entité `User`. |
| **FilesModule** | Upload, historique, suppression | `FilesService`, `FilesController` (routes protégées), config **Multer** (`diskStorage`, nom UUID, `fileFilter` extensions, limite 1 Go), DTO `UploadOptionsDto`. **Isolation par `ownerId`**. |
| **DownloadModule** | Accès public au fichier | `DownloadService` (validité + mot de passe + décompte), `DownloadController` (GET info, POST download en flux). |
| **TasksModule** | Purge automatique | `PurgeService` avec `@Cron` quotidien (`@nestjs/schedule`) : supprime fichiers **et** métadonnées expirés. |
| **common/** | Transversal | `AllExceptionsFilter` (aucune stack trace au client + mapping erreurs Multer→413/400), `AppThrottlerGuard` (rate limit, désactivé en test), transformers, helpers (génération token, extensions interdites). |

### 3.2 Modèle de données

**Table `users`**
| Champ | Type | Contraintes |
| --- | --- | --- |
| id | uuid | PK |
| email | varchar | **unique**, indexé |
| passwordHash | varchar | bcrypt |
| createdAt | timestamp | auto |

**Table `files`**
| Champ | Type | Contraintes / rôle |
| --- | --- | --- |
| id | uuid | PK |
| originalName | varchar | nom affiché (client) |
| storedName | varchar | **nom UUID sur disque** |
| mimeType | varchar | type MIME |
| size | bigint | octets (transformer → number) |
| token | varchar | **unique**, indexé — lien public |
| passwordHash | varchar (nullable) | bcrypt si protégé |
| expiresAt | bigint (epoch) | date d'expiration |
| downloadCount | int | décompte des téléchargements |
| createdAt | timestamp | auto |
| ownerId | uuid | **FK → users**, indexé, `ON DELETE CASCADE` |

Relation : `User 1 —— N File` (un utilisateur possède plusieurs fichiers ; isolation stricte par `ownerId`).

### 3.3 API REST (préfixe `/api`)

| Méthode | Route | Auth | Rôle | Codes |
| --- | --- | --- | --- | --- |
| POST | `/auth/register` | — | Inscription → JWT | 201 / 400 / 409 |
| POST | `/auth/login` | — | Connexion → JWT (24 h) | 200 / 401 |
| POST | `/files` | JWT | Upload (multipart) → lien | 201 / 400 / 401 / 413 |
| GET | `/files` | JWT | Historique (état valide/expiré) | 200 |
| DELETE | `/files/:id` | JWT | Suppression (propriétaire) | 204 / 404 |
| GET | `/download/:token/info` | — | Métadonnées publiques | 200 / 404 / 410 |
| POST | `/download/:token` | — | Téléchargement (mot de passe en body) | 200 / 401 / 404 / 410 |

- Documentation interactive : **Swagger** sur `/api/docs`, schéma exporté dans `docs/openapi.json`.
- Rate limiting : **10/min** sur l'authentification, **60/min** sur le téléchargement.

---

## 4. Front-end — architecture détaillée

### 4.1 Arborescence des vues (fidèle à la maquette Figma)

| Route | Vue | Chrome |
| --- | --- | --- |
| `/` | **Accueil** : « Tu veux partager un fichier ? » + bouton d'upload central | Dégradé + header (Se connecter / Mon espace) |
| `/login`, `/register` | **Cartes d'authentification** (placeholders, vérification du mot de passe) | Dégradé + header |
| `/upload` *(protégée)* | **Ajouter un fichier** : aperçu fichier, mot de passe, expiration → état succès + lien | Dégradé + header |
| `/files` *(protégée)* | **Mes fichiers** : onglets Tous/Actifs/Expiré, lignes (état, cadenas, actions) | **Sidebar** dégradé + contenu clair |
| `/d/:token` | **Téléchargement public** : métadonnées + mot de passe si requis | Dégradé + header |

### 4.2 Organisation du code
- `api/client.ts` : client HTTP typé (fetch), gestion du token et des erreurs.
- `auth/AuthContext.tsx` : contexte React (état d'auth, login/register/logout, JWT en `localStorage`).
- `components/` : `Layout` (2 chromes : sidebar authentifié / dégradé anonyme), `ProtectedRoute`, `Alert` (callouts info/erreur/succès).
- `pages/` : `LandingPage`, `LoginPage`, `RegisterPage`, `UploadPage`, `FilesPage`, `DownloadPage`.
- `utils/format.ts` : formatage (tailles, dates), règles fichiers (extensions interdites) **côté client**.

### 4.3 Accessibilité (PSH)
Labels associés à tous les champs, rôles ARIA sur les alertes (`role="alert"`/`status`),
lien d'évitement, focus visibles, contrastes suffisants, navigation clavier.

### 4.4 Design
Charte issue de la maquette : police **DM Sans**, **dégradé pêche→corail**, cartes blanches
(radius 16px), boutons **sombre** (CTA principal) / **corail** (secondaire), callouts info/erreur/succès.
Bundle de production : **~181 Ko JS / 58 Ko gzip** (budget respecté).

---

## 5. Sécurité (défense en profondeur)

| Mesure | Mise en œuvre |
| --- | --- |
| Mots de passe | **bcrypt** (10 rounds), jamais en clair ni renvoyés |
| Auth | JWT HS256, expiration 24 h, guard sur routes protégées |
| Anti-énumération | Message de connexion identique + comparaison bcrypt factice (temps constant) |
| Tokens de lien | **256 bits** (`crypto.randomBytes(32)`, base64url), non prédictibles (≥ 128 bits) |
| Mot de passe fichier | Optionnel, bcrypt, transmis **en POST** (jamais en query string) |
| Validation | `class-validator` sur tous les DTO (`whitelist` + `forbidNonWhitelisted`) |
| Extensions interdites | `.exe .bat .cmd .msi .dll .sh .ps1` — **client ET serveur** |
| Taille max | **1 Go** (limite Multer + garde-fou applicatif → 413) |
| Isolation | Toute opération filtrée par `ownerId` ; accès tiers → 404 |
| En-têtes / CORS | **Helmet** ; CORS restreint à l'origine du front |
| Rate limiting | **@nestjs/throttler** (auth, download) |
| Injection SQL | Requêtes **paramétrées** (TypeORM) |
| Fuite d'erreurs | Filtre global : aucune stack trace au client |
| Secrets | `.env` gitignoré, `.env.example` fourni |

`npm audit` : **0 critique** ; alertes = outillage de dev/build (non déployé). Détail dans `SECURITY.md`.

---

## 6. Qualité et tests

| Type | Outil | Résultat |
| --- | --- | --- |
| Unitaire / intégration | Jest + Supertest (sqljs) | **24 tests**, couverture **≈ 95 %** (seuil 70 % verrouillé) |
| E2E | Playwright (Chromium) | **3 scénarios** critiques verts |
| Charge | autocannon | `GET /download/:token/info` : **~5 700 req/s**, p99 14 ms, 0 erreur |
| Sécurité | npm audit | 0 critique, analysé |

Détails : `TESTING.md`, `PERF.md`, `SECURITY.md`.
Couverture capturée : `docs/captures/coverage.png`.

---

## 7. Déploiement & exploitation

- **`docker-compose.yml`** : PostgreSQL 16 + volume persistant.
- **`scripts/init-db.sql`** : création rôle + base (idempotent).
- **`scripts/deploy.sh` / `deploy.ps1`** : `.env` + dépendances + **seed** du compte démo (`demo@datashare.io` / `Demo1234`) + build front.
- **Ports** : back `3001` (API + `/api/docs`), front `5173` (proxy `/api` → back).
- **Exploitation** : purge quotidienne des fichiers expirés (cron) ; sauvegarde cohérente base **+** dossier `uploads/`. Détails dans `MAINTENANCE.md`.

---

## 8. Dette technique et évolutions

| Élément | État MVP | Plan |
| --- | --- | --- |
| `synchronize: true` (TypeORM) | Accepté | Migrations avant prod |
| Vulnérabilités `npm audit` (dev/outillage) | Documentées | `npm audit fix` mensuel |
| Stockage local | Suffisant | Abstraction vers stockage objet (S3) si scale |
| Rate limiting en mémoire | Mono-instance | Backend Redis si scale horizontal |
| Antivirus à l'upload | Hors périmètre | Scan de contenu à ajouter |

---

## 9. Chronologie de réalisation (historique Git — conventional commits)

`chore: init monorepo` → `feat(back): API NestJS (config, entités)` →
`feat(back): auth JWT (US03/US04)` → `feat(back): upload/historique/suppression (US01/US05/US06)` →
`feat(back): téléchargement public (US02)` → `feat(back): sécurité + Swagger + purge (US10)` →
`test(back): Jest+Supertest (couverture 95%)` → `feat(front): app React (routing, auth)` →
`feat(front): pages upload/historique/téléchargement` → `test(e2e): Playwright + autocannon` →
`chore(scripts): déploiement` → `docs: documentation complète` →
`feat(front): alignement + reproduction fidèle de la maquette Figma`.
