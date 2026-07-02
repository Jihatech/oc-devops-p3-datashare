# Plan de tests — DataShare

## 1. Stratégie

| Niveau | Outil | Portée |
| --- | --- | --- |
| Unitaire / intégration | **Jest + Supertest** | API back-end (toutes les User Stories), via une base **sqljs** en mémoire |
| End-to-end | **Playwright** | 3 parcours critiques dans un vrai navigateur (back + front réels) |
| Charge | **autocannon** | endpoint public critique `GET /api/download/:token/info` |
| Sécurité | **npm audit** | dépendances back & front (voir [SECURITY.md](SECURITY.md)) |

Objectif de couverture : **≥ 70 %**. Résultat obtenu : **≈ 95 %** (statements 94,9 %, branches 72,7 %,
functions 93,3 %, lines 95,0 %). Le seuil est **verrouillé dans la config Jest**
(`coverageThreshold`) : le build échoue sous 70 %.

## 2. Exécution

```bash
# Back-end — tests + couverture
cd backend
npm run test:cov                 # rapport texte + HTML dans backend/coverage/

# E2E — 3 scénarios (démarre automatiquement back+front en mémoire)
cd frontend
npm run test:e2e:install         # installe Chromium (une seule fois)
npm run test:e2e                 # rapport HTML dans frontend/playwright-report/
```

## 3. Couverture des User Stories (tests d'intégration)

| Cas testé | US | Résultat attendu |
| --- | --- | --- |
| Inscription valide | US03 | 201 + JWT |
| E-mail déjà utilisé | US03 | 409 |
| E-mail invalide / mot de passe < 8 | US03 | 400 |
| Connexion valide | US04 | 200 + JWT |
| Mauvais mot de passe **et** e-mail inconnu → même message | US04 | 401, message identique |
| Route protégée sans token / token invalide | US03/04 | 401 |
| Upload d'un fichier | US01 | 201 + lien + token (≥ 128 bits) |
| Upload sans authentification | US01 | 401 |
| Extension interdite (`.exe`) | US01 | 400 |
| Expiration hors bornes 1–7 / mot de passe < 6 | US01 | 400 |
| Taille > 1 Go (test unitaire ciblé) | US01 | 413 |
| Historique avec état valide/expiré | US05 | 200 + liste |
| Isolation : B ne voit/supprime pas les fichiers de A | US06 | invisible / 404 |
| Suppression de son fichier puis re-suppression | US06 | 204 puis 404 |
| Métadonnées publiques | US02 | 200 (nom, type, taille, expiration, protégé) |
| Token inconnu | US02 | 404 |
| Lien expiré | US02 | 410 |
| Téléchargement non protégé + **décompte** | US02 | 200 + compteur incrémenté |
| Mot de passe manquant / incorrect / correct | US02 | 401 / 401 / 200 |
| Purge des fichiers expirés | US10 | fichiers expirés supprimés, valides conservés |

**Total : 24 tests, tous verts.**

## 4. Scénarios E2E (Playwright)

1. **Upload → téléchargement anonyme** : inscription, dépôt d'un fichier, récupération du lien,
   ouverture dans une **session anonyme**, téléchargement réussi.
2. **Fichier protégé** : mauvais mot de passe **refusé** (message d'erreur), puis bon mot de passe **accepté**.
3. **Suppression avec confirmation** : dépôt, suppression via la boîte de confirmation, disparition de l'historique.

**Total : 3 scénarios, tous verts** (~11 s).

## 5. Critères d'acceptation (Definition of Done)
- [x] Tous les tests unitaires/intégration verts (24/24).
- [x] Couverture ≥ 70 % (obtenue : ≈ 95 %).
- [x] 3 scénarios E2E verts.
- [x] Codes HTTP conformes (201/204/400/401/404/409/410/413).
- [x] Aucune stack trace renvoyée au client (filtre global).

## 6. Rapport de couverture

Résumé texte : [`docs/captures/coverage.txt`](docs/captures/coverage.txt).
Rapport HTML complet généré localement dans `backend/coverage/lcov-report/index.html` (`npm run test:cov`).
