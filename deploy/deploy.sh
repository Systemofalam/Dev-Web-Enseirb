#!/usr/bin/env bash
# Déploiement de SeenFlix sur le VPS.
# Lancé par GitHub Actions après chaque merge sur main (ou à la main : bash deploy/deploy.sh).
set -euo pipefail   # la moindre erreur arrête tout et la GitHub Action passe en rouge

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DATA_DIR=/var/lib/seenflix
WEB_DIR=/var/www/seenflix

# Variables de prod (PORT, DATABASE_URL, token TMDB...) : fichier .env à la racine, jamais commité
set -a; source "$APP_DIR/.env"; set +a

echo "==> Build (rien n'est encore touché en prod)"
cd "$APP_DIR/backend/database"
npm ci --include=dev --no-audit --no-fund   # NODE_ENV=production dans .env : sans --include=dev, npm saute les devDependencies (vite, prisma...)
npx --no-install prisma generate

cd "$APP_DIR/backend"
npm ci --include=dev --no-audit --no-fund
npm run docs:build

cd "$APP_DIR/frontend"
npm ci --include=dev --no-audit --no-fund
npm run build

echo "==> Sauvegarde de la base"
DB_FILE="${DATABASE_URL#file:}"
if [ -f "$DB_FILE" ]; then
  mkdir -p "$DATA_DIR/backups"
  sqlite3 "$DB_FILE" ".backup '$DATA_DIR/backups/prod-$(date +%Y%m%d-%H%M%S).db'"
  ls -1t "$DATA_DIR"/backups/*.db | tail -n +11 | xargs -r rm --   # garde les 10 dernières
fi

echo "==> Migrations"
cd "$APP_DIR/backend/database"
npx --no-install prisma migrate deploy

echo "==> Redémarrage de l'API"
pm2 startOrReload "$APP_DIR/deploy/ecosystem.config.cjs" --update-env
pm2 save

echo "==> Publication du front"
rsync -a --delete "$APP_DIR/frontend/dist/" "$WEB_DIR/"

echo "Déployé : $(git -C "$APP_DIR" rev-parse --short HEAD)"