# Performance — DataShare

## 1. Test de charge (back-end)

**Outil** : autocannon · **Endpoint** : `GET /api/download/:token/info` (route publique la plus sollicitée,
consultée avant chaque téléchargement) · **Charge** : 50 connexions concurrentes, 15 s.

Reproduire :
```bash
# 1) Démarrer un serveur (rate limiting désactivé pour mesurer la latence brute) :
cd backend
NODE_ENV=test DB_DRIVER=sqljs JWT_SECRET=perf PORT=3001 npx ts-node -r tsconfig-paths/register src/main.ts
# 2) Lancer le test dans un autre terminal :
node perf/load-test.js
```

### Résultats

| Métrique | Valeur |
| --- | --- |
| Requêtes/s (moyenne) | **≈ 5 722** |
| Requêtes totales (15 s) | **85 820** |
| Latence moyenne | **8,24 ms** |
| Latence p50 / p90 / p99 | 8 ms / 10 ms / **14 ms** |
| Latence max | 38 ms |
| Débit | ≈ 6,4 Mo/s |
| Erreurs / timeouts / non-2xx | **0 / 0 / 0** |

Données brutes : [`backend/perf/perf-result.json`](backend/perf/perf-result.json).

### Interprétation
- L'endpoint critique tient **> 5 000 req/s** avec une **latence p99 de 14 ms** et **aucune erreur** :
  très confortable pour l'usage visé (transfert de fichiers entre particuliers).
- La lecture des métadonnées est une simple requête indexée (`token` unique) → coût quasi constant.
- Le **rate limiting** (60/min par IP sur le téléchargement) protège en conditions réelles ; il a été
  désactivé ici uniquement pour mesurer la performance brute du endpoint.

## 2. Budget de performance (front-end)

Bundle de production (`npm run build`) :

| Ressource | Taille | Gzip |
| --- | --- | --- |
| JS (`index.js`) | 177,7 Ko | **57,4 Ko** |
| CSS | 3,8 Ko | 1,4 Ko |
| HTML | 0,5 Ko | 0,3 Ko |

**Budget cible** : JS gzip < 150 Ko, CSS < 30 Ko → **respecté** (marge importante).
Choix contribuant au budget : React + Router uniquement, **CSS maison** (aucun framework CSS lourd),
aucune dépendance UI superflue.

**Lighthouse (indicatif)** : application légère, rendu quasi instantané en local ; scores attendus
Performance/Accessibilité élevés (labels, contrastes, structure sémantique — voir a11y ci-dessous).

## 3. Métriques suivies
- Temps de réponse API (p50/p99) sur les endpoints critiques.
- Taux d'erreurs (non-2xx) et timeouts.
- Taille des bundles front (budget CI possible en évolution).
- Volume disque `uploads/` (surveillé, borné par la purge quotidienne — voir MAINTENANCE.md).

## 4. Accessibilité (rappel)
Labels associés à tous les champs, rôles ARIA sur les alertes (`role="alert"`/`status`),
lien d'évitement, focus visibles, contrastes suffisants, navigation clavier — conformément aux exigences PSH.
