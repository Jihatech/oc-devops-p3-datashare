# Déploiement DataShare (dev) sous Windows : BDD + dépendances + seed + build front.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  DataShare — déploiement (développement)" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# 1. Fichiers d'environnement
if (-not (Test-Path backend/.env))  { Copy-Item backend/.env.example backend/.env;  Write-Host "-> backend/.env créé" }
if (-not (Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env; Write-Host "-> frontend/.env créé" }

# 2. Base de données PostgreSQL (Docker)
Write-Host "-> Démarrage de PostgreSQL (docker compose up -d)"
docker compose up -d

Write-Host "-> Attente de la disponibilité de la base..."
for ($i = 0; $i -lt 30; $i++) {
  docker compose exec -T db pg_isready -U datashare *> $null
  if ($LASTEXITCODE -eq 0) { break }
  Start-Sleep -Seconds 2
}

# 3. Back-end : dépendances + compte de démonstration
Write-Host "-> Installation des dépendances back-end"
Push-Location backend; npm ci; Write-Host "-> Seed du compte de démonstration"; npm run seed; Pop-Location

# 4. Front-end : dépendances + build
Write-Host "-> Installation des dépendances + build front-end"
Push-Location frontend; npm ci; npm run build; Pop-Location

Write-Host ""
Write-Host "==========================================" -ForegroundColor Green
Write-Host "  Déploiement terminé" -ForegroundColor Green
Write-Host "  Back-end : (cd backend; npm run start:dev)   -> http://localhost:3001/api"
Write-Host "  Front-end: (cd frontend; npm run dev)        -> http://localhost:5173"
Write-Host "  Swagger  : http://localhost:3001/api/docs"
Write-Host "  Compte démo : demo@datashare.io / Demo1234"
Write-Host "==========================================" -ForegroundColor Green
