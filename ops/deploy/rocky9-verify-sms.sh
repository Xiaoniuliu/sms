#!/usr/bin/env bash
set -euo pipefail

cd /home/sms/sms

docker compose ps

echo "---health---"
for _ in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:18080/actuator/health; then
    echo
    break
  fi
  sleep 2
done

echo "---nginx---"
curl -I http://127.0.0.1:4175/ | head

echo "---login-cors---"
curl -i -X OPTIONS http://127.0.0.1:4175/api/auth/login \
  -H 'Origin: http://58.252.235.60:4175' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: authorization,content-type' | head -20

echo "---login-api---"
curl -fsS http://127.0.0.1:4175/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"sms.admin","password":"admin123"}' | head -c 300
echo
