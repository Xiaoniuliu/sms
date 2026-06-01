#!/usr/bin/env bash
set -euo pipefail

# Safe deploy helper for the SMS 136 Docker host.
# Run on 172.16.10.136 as user sms after uploading a source tarball.
# This script backs up MySQL, .env, source, and attachment inventory before
# applying schema/data cleanup and restarting app/nginx only.

DEPLOY_DIR="${DEPLOY_DIR:-/home/sms/sms}"
BACKUP_ROOT="${BACKUP_ROOT:-/home/sms/backups}"
SOURCE_TAR="${1:-/home/sms/flow-action-deploy-source.tar.gz}"
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="$BACKUP_ROOT/flow-action-$STAMP"
STAGING_DIR="/home/sms/sms.staging-flow-action-$STAMP"
PREV_DIR="/home/sms/sms.prev-flow-action-$STAMP"

die() {
  echo "ERROR: $*" >&2
  exit 1
}

require_path_under_home_sms() {
  case "$1" in
    /home/sms/*) ;;
    *) die "Refusing to operate outside /home/sms: $1" ;;
  esac
}

require_file() {
  [ -f "$1" ] || die "Missing required file: $1"
}

require_dir() {
  [ -d "$1" ] || die "Missing required directory: $1"
}

require_path_under_home_sms "$DEPLOY_DIR"
require_path_under_home_sms "$BACKUP_DIR"
require_path_under_home_sms "$STAGING_DIR"
require_path_under_home_sms "$PREV_DIR"
require_file "$SOURCE_TAR"
require_dir "$DEPLOY_DIR"

cd "$DEPLOY_DIR"

echo "Creating backup directory: $BACKUP_DIR"
mkdir -p "$BACKUP_DIR"

echo "Backing up MySQL database..."
docker exec sms-db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --default-character-set=utf8mb4 --single-transaction --routines --triggers sms' \
  > "$BACKUP_DIR/sms-before-flow-action.sql"

if [ -f "$DEPLOY_DIR/.env" ]; then
  echo "Backing up .env..."
  cp "$DEPLOY_DIR/.env" "$BACKUP_DIR/sms-env-before-flow-action.env"
fi

echo "Backing up current source tree..."
tar \
  --exclude='.git' \
  --exclude='.codex' \
  --exclude='.env' \
  --exclude='target' \
  --exclude='frontend/node_modules' \
  --exclude='frontend/dist' \
  --exclude='ops/mysql/backups' \
  -czf "$BACKUP_DIR/sms-source-before-flow-action.tar.gz" \
  -C "$DEPLOY_DIR" .

echo "Recording attachment volume inventory..."
docker compose exec -T sms-app sh -lc 'find /app/.local/attachments/mysql -printf "%p,%s,%TY-%Tm-%Td %TH:%TM:%TS\n" 2>/dev/null || true' \
  > "$BACKUP_DIR/sms-attachments-before-flow-action.csv"

echo "Preparing staged source..."
mkdir -p "$STAGING_DIR"
tar -xzf "$SOURCE_TAR" -C "$STAGING_DIR"
if [ -f "$DEPLOY_DIR/.env" ]; then
  cp "$DEPLOY_DIR/.env" "$STAGING_DIR/.env"
fi

require_file "$STAGING_DIR/docker-compose.yml"
require_file "$STAGING_DIR/Dockerfile"
require_file "$STAGING_DIR/ops/mysql/2026-05-25-safety-report-rectification-flow-upgrade.sql"
require_file "$STAGING_DIR/ops/mysql/cleanup-business-flow-test-data.sql"

echo "Moving current source to: $PREV_DIR"
mv "$DEPLOY_DIR" "$PREV_DIR"
mv "$STAGING_DIR" "$DEPLOY_DIR"
cd "$DEPLOY_DIR"

echo "Applying schema alignment..."
docker compose exec -T sms-db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" --default-character-set=utf8mb4 sms' \
  < ops/mysql/2026-05-25-safety-report-rectification-flow-upgrade.sql

echo "Cleaning old business-flow test data..."
docker compose exec -T sms-db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" --default-character-set=utf8mb4 sms' \
  < ops/mysql/cleanup-business-flow-test-data.sql

echo "Building sms-app image..."
docker compose build sms-app

echo "Restarting sms-app and sms-nginx without touching volumes..."
docker compose up -d sms-app sms-nginx

echo "Verifying services..."
docker compose ps
curl -fsS http://127.0.0.1:18080/actuator/health
curl -fsSI http://127.0.0.1:4175/ | head -n 5

echo "Done. Backups: $BACKUP_DIR"
echo "Previous source: $PREV_DIR"
