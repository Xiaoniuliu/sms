#!/usr/bin/env bash
set -euo pipefail

dump_file="${1:?dump file path is required}"
app_dir="/home/sms/sms"
backup_dir="/home/sms/backups"

cd "$app_dir"

for _ in $(seq 1 60); do
  if docker exec sms-db sh -c 'mysqladmin ping -uroot -p"$MYSQL_ROOT_PASSWORD" --silent' >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

docker exec sms-db sh -c 'mysqladmin ping -uroot -p"$MYSQL_ROOT_PASSWORD" --silent' >/dev/null

mkdir -p "$backup_dir"
if docker exec sms-db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -Nse "select table_name from information_schema.tables where table_schema = '\''sms'\'' limit 1"' | grep -q .; then
  docker exec sms-db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines --triggers sms' \
    > "$backup_dir/sms-before-import-$(date +%Y%m%d-%H%M%S).sql"
fi

docker exec -i sms-db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" sms' < "$dump_file"
docker exec sms-db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -Nse "select count(*) from sms.sys_user"'
echo "import_ok"
