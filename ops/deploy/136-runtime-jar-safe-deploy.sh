#!/usr/bin/env bash
set -euo pipefail

DEPLOY_DIR="${DEPLOY_DIR:-/home/sms/sms}"
BACKUP_ROOT="${BACKUP_ROOT:-/home/sms/backups}"
APP_JAR="${APP_JAR:-$DEPLOY_DIR/deploy/app.jar}"
MIGRATION_SQL="${MIGRATION_SQL:-$DEPLOY_DIR/deploy/2026-05-25-safety-report-rectification-flow-upgrade.sql}"
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="$BACKUP_ROOT/report-rectification-upgrade-$STAMP"

die() {
  echo "ERROR: $*" >&2
  exit 1
}

case "$DEPLOY_DIR" in
  /home/sms/*) ;;
  *) die "Refusing DEPLOY_DIR outside /home/sms: $DEPLOY_DIR" ;;
esac

case "$BACKUP_DIR" in
  /home/sms/*) ;;
  *) die "Refusing BACKUP_DIR outside /home/sms: $BACKUP_DIR" ;;
esac

[ -d "$DEPLOY_DIR" ] || die "Missing deploy dir: $DEPLOY_DIR"
[ -f "$APP_JAR" ] || die "Missing app jar: $APP_JAR"
[ -f "$MIGRATION_SQL" ] || die "Missing migration SQL: $MIGRATION_SQL"

cd "$DEPLOY_DIR"

echo "Creating backup directory: $BACKUP_DIR"
mkdir -p "$BACKUP_DIR"

echo "Backing up MySQL..."
docker exec sms-db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --default-character-set=utf8mb4 --single-transaction --routines --triggers sms' \
  > "$BACKUP_DIR/sms-before-report-rectification-upgrade.sql"
test -s "$BACKUP_DIR/sms-before-report-rectification-upgrade.sql"

if [ -f "$DEPLOY_DIR/.env" ]; then
  echo "Backing up .env..."
  cp "$DEPLOY_DIR/.env" "$BACKUP_DIR/sms-env-before-report-rectification-upgrade.env"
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
  -czf "$BACKUP_DIR/sms-source-before-report-rectification-upgrade.tar.gz" \
  -C "$DEPLOY_DIR" .

echo "Recording attachment inventory..."
docker compose exec -T sms-app sh -lc 'find /app/.local/attachments/mysql -printf "%p,%s,%TY-%Tm-%Td %TH:%TM:%TS\n" 2>/dev/null || true' \
  > "$BACKUP_DIR/sms-attachments-before-report-rectification-upgrade.csv"

echo "Applying MySQL migration..."
mkdir -p "$DEPLOY_DIR/ops/mysql"
cp "$MIGRATION_SQL" "$DEPLOY_DIR/ops/mysql/2026-05-25-safety-report-rectification-flow-upgrade.sql"
docker compose exec -T sms-db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" --default-character-set=utf8mb4 sms' \
  < "$DEPLOY_DIR/ops/mysql/2026-05-25-safety-report-rectification-flow-upgrade.sql"

echo "Preparing runtime Dockerfile..."
cat > "$DEPLOY_DIR/Dockerfile.runtime" <<'EOF'
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY deploy/app.jar app.jar
EXPOSE 18080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
EOF

SMS_IMAGE_TAG_VALUE="$(
  if [ -f "$DEPLOY_DIR/.env" ]; then
    grep -E '^SMS_IMAGE_TAG=' "$DEPLOY_DIR/.env" | tail -n 1 | cut -d= -f2- || true
  fi
)"
SMS_IMAGE_TAG_VALUE="${SMS_IMAGE_TAG_VALUE:-test}"

echo "Building runtime image cargo-air-sms:$SMS_IMAGE_TAG_VALUE..."
docker build -f "$DEPLOY_DIR/Dockerfile.runtime" -t "cargo-air-sms:$SMS_IMAGE_TAG_VALUE" "$DEPLOY_DIR"

echo "Restarting sms-app and sms-nginx without touching data volumes..."
docker compose up -d --no-build --force-recreate sms-app sms-nginx

echo "Verifying services..."
docker compose ps
curl -fsS http://127.0.0.1:18080/actuator/health
curl -fsSI http://127.0.0.1:4175/ | head -n 5

echo "Done. BACKUP_DIR=$BACKUP_DIR"
