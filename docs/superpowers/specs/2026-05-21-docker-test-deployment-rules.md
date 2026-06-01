# Docker Test Deployment Rules

## 1. Purpose

This spec defines the hard rules for SMS test releases on Rocky 9 before Jenkins is introduced.

The current goal is business department trial access, not production hardening. Deployment must be repeatable, preserve real MySQL data, and avoid hidden local-only behavior.

## 2. Non-Negotiable Constraints

- Docker test deployment must preserve existing MySQL data and attachment files.
- Never run `docker compose down -v` on a test or production-like environment.
- Never remove Docker volumes named for MySQL data or SMS attachments unless there is an explicit written data wipe approval.
- Never rerun destructive database initialization against an existing MySQL database.
- The H2 profile is not valid for deployment, regression, workflow closure, or business trial acceptance.
- All deployed backend containers must run with `SPRING_PROFILES_ACTIVE=mysql`.
- Every release attempt must back up MySQL before replacing the application container.
- Public access should go through Nginx only. Backend, MySQL, and Redis ports must not be exposed to the public network.
- CORS origins must be explicit. Do not use unrestricted wildcard origins for business testing.

## 3. Current Test Deployment Shape

Use Docker Compose on Rocky 9 for the manual test phase:

- `sms-nginx` exposes the Web system on port `4175`.
- `sms-app` serves the Spring Boot backend and the built frontend static assets.
- `sms-db` stores real MySQL 8 data in the `mysql-data` volume.
- `sms-redis` is internal support infrastructure.
- `sms-attachments` stores uploaded files and evidence attachments.

The frontend is built during Docker image creation and copied into Spring Boot static resources. The test deployment should not depend on a separate Vite dev server.

## 4. Allowed Update Command

Normal test release update:

```bash
docker compose build sms-app
docker compose up -d
```

This updates the application container while preserving MySQL and attachment volumes.

Before each update:

```bash
docker exec sms-db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines --triggers sms' > "backup/sms-$(date +%Y%m%d-%H%M%S).sql"
```

## 5. Forbidden Commands

These commands are forbidden on the business test server unless a separate data wipe plan is approved:

```bash
docker compose down -v
docker volume rm sms_mysql-data
docker volume rm sms_sms-attachments
docker system prune --volumes
```

`docker compose down` without `-v` is allowed only when stopping the stack intentionally, but `docker compose up -d` is preferred for normal releases.

## 6. Database Initialization Rule

`sql/mysql/001_sms_phase1_init.sql` is only for first bootstrap of an empty MySQL volume.

For an existing test database:

- apply idempotent migration SQL only
- review SQL before running
- back up the database first
- do not drop/recreate business tables

If schema changes are needed during business testing, create a dedicated patch under `ops/mysql/` and verify it against the existing MySQL database.

## 7. Environment Variables

The test server must define these values through `.env` or the shell:

```bash
SMS_HTTP_PORT=4175
SMS_DB_USERNAME=sms
SMS_DB_PASSWORD=<strong password>
SMS_DB_ROOT_PASSWORD=<strong root password>
SMS_WEB_CORS_ALLOWED_ORIGIN_PATTERNS=http://58.252.235.60:4175,http://172.16.10.136,http://172.16.10.136:4175
```

Add future domains explicitly, for example:

```bash
SMS_WEB_CORS_ALLOWED_ORIGIN_PATTERNS=http://58.252.235.60:4175,http://172.16.10.136:4175,https://sms.example.com
```

## 8. SSH and Credential Handling

- Root SSH may be used for first setup only.
- Use a temporary root password and rotate it after deployment.
- Do not commit `.env`, passwords, SQL dumps, or server private keys.
- After the first setup, prefer a restricted deploy user or Jenkins credential binding.

## 9. Jenkins Transition

Jenkins can be introduced after business testing stabilizes.

When Jenkins is introduced:

- Jenkins builds and tests the image.
- Jenkins pushes an immutable image tag to a registry.
- The Rocky 9 server pulls the image and runs `docker compose up -d`.
- The server should not build from source during normal Jenkins releases.
- Database volumes and attachment volumes remain outside the application image lifecycle.

## 10. Acceptance Checks

After each Docker test deployment:

- `docker compose ps` shows `sms-app`, `sms-db`, `sms-nginx`, and `sms-redis` running.
- `curl http://127.0.0.1:18080/actuator/health` returns `UP`.
- `curl http://127.0.0.1:4175/` returns the frontend HTML.
- Public URL `http://58.252.235.60:4175` can open the login page.
- LAN URL `http://172.16.10.136:4175` can open the login page if reachable from the client network.
- Login works with the five current test personas.
- Existing MySQL reports, rectification tasks, users, roles, and attachments remain visible after update.
