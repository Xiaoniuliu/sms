param(
  [string] $Workspace = "D:\sms",
  [string] $OutputRoot = "D:\sms\migration-export"
)

$ErrorActionPreference = "Stop"

function Invoke-CheckedRobocopy {
  param(
    [string] $Source,
    [string] $Destination,
    [string[]] $ExtraArgs,
    [string] $LogPath
  )

  $args = @($Source, $Destination) + $ExtraArgs
  robocopy @args | Out-File -Append -FilePath $LogPath -Encoding UTF8
  if ($LASTEXITCODE -ge 8) {
    throw "robocopy failed with exit code ${LASTEXITCODE}: $Source -> $Destination"
  }
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$root = Join-Path $OutputRoot ("sms-macos-migration-" + $stamp)

New-Item -ItemType Directory -Force -Path $root | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $root "git") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $root "codex-home") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $root "ssh-public") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $root "mem") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $root "project-copy") | Out-Null

Set-Location $Workspace

Write-Host "Generating git bundle..."
git bundle create (Join-Path $root "git\sms-full-history.bundle") --all
git status --short | Out-File -FilePath (Join-Path $root "git\git-status-short.txt") -Encoding UTF8
git rev-parse HEAD | Out-File -FilePath (Join-Path $root "git\head.txt") -Encoding UTF8
git branch --show-current | Out-File -FilePath (Join-Path $root "git\branch.txt") -Encoding UTF8
git diff --binary | Out-File -FilePath (Join-Path $root "git\worktree.diff") -Encoding UTF8
git diff --cached --binary | Out-File -FilePath (Join-Path $root "git\staged.diff") -Encoding UTF8
git ls-files --others --exclude-standard | Out-File -FilePath (Join-Path $root "git\untracked-files.txt") -Encoding UTF8

Write-Host "Copying project snapshot..."
$projectDest = Join-Path $root "project-copy"
Invoke-CheckedRobocopy `
  -Source $Workspace `
  -Destination $projectDest `
  -ExtraArgs @(
    "/E", "/R:1", "/W:1",
    "/XD", ".git", "node_modules", "target", "frontend\node_modules", "frontend\dist", "migration-export", ".codex", "ops\mysql\backups",
    "/XF", ".env", ".env.*", "auth.json", "cap_sid", "*.log"
  ) `
  -LogPath (Join-Path $root "project-copy-robocopy.log")

Write-Host "Copying selected Codex history/config..."
$codex = Join-Path $env:USERPROFILE ".codex"
$codexDest = Join-Path $root "codex-home"
if (Test-Path $codex) {
  foreach ($dir in @("sessions", "archived_sessions", "skills", "rules", "memories")) {
    $src = Join-Path $codex $dir
    if (Test-Path $src) {
      Invoke-CheckedRobocopy `
        -Source $src `
        -Destination (Join-Path $codexDest $dir) `
        -ExtraArgs @("/E", "/R:1", "/W:1", "/XD", "node_modules", ".git", "cache") `
        -LogPath (Join-Path $root "codex-robocopy.log")
    }
  }

  foreach ($file in @("config.toml", "session_index.jsonl", "memories_1.sqlite", "memories_1.sqlite-wal", "memories_1.sqlite-shm")) {
    $srcFile = Join-Path $codex $file
    if (Test-Path $srcFile) {
      Copy-Item -LiteralPath $srcFile -Destination $codexDest -Force
    }
  }
}

Write-Host "Copying SSH public metadata only..."
$ssh = Join-Path $env:USERPROFILE ".ssh"
if (Test-Path $ssh) {
  foreach ($file in @("id_ed25519.pub", "known_hosts", "known_hosts.old")) {
    $srcFile = Join-Path $ssh $file
    if (Test-Path $srcFile) {
      Copy-Item -LiteralPath $srcFile -Destination (Join-Path $root "ssh-public") -Force
    }
  }
}

Write-Host "Writing Mem context note..."
$memText = @'
# SMS Mem Context Export - 2026-06-01

This file is a local migration note for the SMS project context that was available through Mem during the Windows Codex session. It is not a full Mem database export. On macOS, reconnect the Mem connector with the same Mem account and verify search for: `SMS Docker 部署上下文 - Rocky 9 测试服务器 172.16.10.136`.

## 136 Docker Deployment Context

- Server LAN IP: 172.16.10.136
- Public URL: http://58.252.235.60:4175
- LAN URL: http://172.16.10.136:4175
- SSH user: sms
- Deploy directory: /home/sms/sms
- Docker services: sms-app, sms-db, sms-nginx, sms-redis
- Public entry: sms-nginx on 4175
- Backend: sms-app on 127.0.0.1:18080 inside host mapping
- MySQL: sms-db, database sms, real MySQL profile only
- Redis: sms-redis
- Volumes that must be preserved: mysql-data, sms-attachments

## Hard Deployment Rules

- Do not use H2 as deployment or acceptance baseline.
- Do not run `docker compose down -v`.
- Do not delete mysql-data or sms-attachments Docker volumes.
- Do not run `docker system prune --volumes`.
- Do not rerun destructive initial SQL against an existing MySQL database.
- Always back up MySQL before schema migration or deployment.
- Do not commit `.env`, passwords, SQL dumps, SSH private keys, or connector tokens.

## Recommended Deployment Flow

1. Build frontend locally.
2. Copy frontend dist into Spring static resources.
3. Build or update local jar.
4. Upload jar to `/home/sms/sms/deploy/app.jar`.
5. Back up MySQL, `.env`, source tree, and attachment inventory.
6. Apply idempotent SQL patches under `ops/mysql`.
7. Build runtime image `cargo-air-sms:test` from `Dockerfile.runtime`.
8. Restart only `sms-app` and `sms-nginx`.
9. Verify `docker compose ps`, `/actuator/health`, 4175 page, and login.

## Latest Known Deployment

- Date: 2026-05-28
- Backup directory: /home/sms/backups/report-rectification-upgrade-20260528-200230
- Uploaded jar: /home/sms/sms/deploy/app.jar
- Runtime image: cargo-air-sms:test
- Restarted: sms-app, sms-nginx
- Preserved: sms-db, sms-redis, mysql-data, sms-attachments
- Verification passed:
  - sms-app/sms-db/sms-nginx/sms-redis all Up
  - http://127.0.0.1:18080/actuator/health returned UP
  - http://127.0.0.1:4175 returned HTTP 200
  - http://172.16.10.136:4175 returned 200
  - http://58.252.235.60:4175 returned 200
  - sms.admin/admin123 login succeeded, displayName 信息管理员
  - safety.owner/admin123 login succeeded, displayName 安全系统负责人

## Project Rules Reminder

Follow `AGENTS.md` in the repository. Key points:

- Frontend must support real business workflows, not invented pages/buttons/stages/role perspectives.
- People fields must display readable names such as displayName, not internal IDs.
- Attachments follow action upload and read-only detail display.
- Business pages should use table workbench plus right drawer and prefer `frontend/src/components/sms` wrappers.
- Acceptance for workflow changes must use real MySQL.

## macOS Recovery Check

After moving to macOS:

```bash
git clone sms-full-history.bundle sms
cd sms
npm --prefix frontend install
npm --prefix frontend run build
mvn -DskipTests package
ssh sms@172.16.10.136
```

Then reconnect Mem in Codex and search:

```text
136 Docker 部署上下文
SMS 系统交接上下文
```
'@
$memText | Out-File -FilePath (Join-Path $root "mem\sms-mem-context-20260601.md") -Encoding UTF8

Write-Host "Writing manifest..."
$manifest = @"
# SMS macOS Migration Package

Created: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss zzz")
Source workspace: $Workspace
Package root: $root

## Contents

- git/sms-full-history.bundle: full Git history bundle.
- git/worktree.diff: unstaged working tree diff.
- git/staged.diff: staged diff, if any.
- git/untracked-files.txt: untracked file list.
- project-copy/: sanitized project snapshot excluding .git, node_modules, target, frontend/dist, .env, logs, and migration-export.
- codex-home/: selected Codex sessions, archived sessions, skills, rules, local memories, config, and session index.
- mem/sms-mem-context-20260601.md: local SMS/Mem context note. Reconnect the Mem connector on macOS for full cloud records.
- ssh-public/: public SSH key and known_hosts only. Private keys are intentionally excluded.

## Excluded Deliberately

- .env and .env.*
- SSH private keys
- Codex auth.json, connector tokens, sandbox secrets, browser/cache directories
- node_modules, target, frontend/dist
- Docker volumes and MySQL data files

## Restore Notes

Use Git bundle as the authoritative history. Use project-copy only to recover uncommitted/untracked workspace state.
"@
$manifest | Out-File -FilePath (Join-Path $root "README-MIGRATION.md") -Encoding UTF8

Write-Host "Writing file manifest..."
Get-ChildItem -LiteralPath $root -Recurse -File |
  Select-Object FullName, Length |
  Export-Csv -NoTypeInformation -Encoding UTF8 -Path (Join-Path $root "file-manifest.csv")

Write-Host "Creating zip..."
$zip = $root + ".zip"
Compress-Archive -Path (Join-Path $root "*") -DestinationPath $zip -Force

Write-Host "PACKAGE_ROOT=$root"
Write-Host "PACKAGE_ZIP=$zip"
Get-Item $zip | Select-Object FullName, Length, LastWriteTime
