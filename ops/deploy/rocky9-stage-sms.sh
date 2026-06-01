#!/usr/bin/env bash
set -euo pipefail

source_archive="${1:?source archive path is required}"
env_file="${2:?env file path is required}"

app_dir="/home/sms/sms"
backup_dir="/home/sms/backups"

install -d -o sms -g sms "$app_dir" "$backup_dir"

if find "$app_dir" -mindepth 1 -maxdepth 1 | read -r _; then
  tar -czf "$backup_dir/sms-source-before-$(date +%Y%m%d-%H%M%S).tar.gz" -C "$app_dir" .
fi

find "$app_dir" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
tar -xzf "$source_archive" -C "$app_dir"
cp "$env_file" "$app_dir/.env"
chmod 600 "$app_dir/.env"
chown -R sms:sms "$app_dir" "$backup_dir"

cd "$app_dir"
docker compose config --quiet
echo "compose_config_ok"
