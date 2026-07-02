#!/usr/bin/env bash
# Déploiement DataShare (dev) : BDD + dépendances + seed + build front.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "=========================================="
echo "  DataShare — déploiement (développement)"
echo "=========================================="

# 1. Fichiers d'environnement
[ -f backend/.env ]  || { cp backend/.env.example backend/.env;  echo "→ backend/.env créé depuis l'exemple"; }
[ -f frontend/.env ] || { cp frontend/.env.example frontend/.env; echo "→ frontend/.env créé depuis l'exemple"; }

# 2. Base de données PostgreSQL (Docker)
echo "→ Démarrage de PostgreSQL (docker compose up -d)"
docker compose up -d

echo "→ Attente de la disponibilité de la base…"
for i in $(seq 1 30); do
  if docker compose exec -T db pg_isready -U datashare >/dev/null 2>&1; then break; fi
  sleep 2
done

# 3. Back-end : dépendances + compte de démonstration
echo "→ Installation des dépendances back-end"
( cd backend && npm ci )
echo "→ Création du compte de démonstration (seed)"
( cd backend && npm run seed )

# 4. Front-end : dépendances + build
echo "→ Installation des dépendances + build front-end"
( cd frontend && npm ci && npm run build )

cat <<'EOF'

==========================================
  Déploiement terminé ✔
------------------------------------------
Démarrer le back-end : (cd backend && npm run start:dev)   → http://localhost:3001/api
Démarrer le front-end: (cd frontend && npm run dev)        → http://localhost:5173
Swagger              :                                       http://localhost:3001/api/docs
Compte de démo       : demo@datashare.io / Demo1234
==========================================
EOF
