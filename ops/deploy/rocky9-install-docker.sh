#!/usr/bin/env bash
set -euo pipefail

dnf -y install dnf-plugins-core

dnf config-manager --add-repo https://mirrors.aliyun.com/docker-ce/linux/centos/docker-ce.repo
dnf makecache --refresh

dnf -y install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

mkdir -p /home/docker-data /etc/docker
cat >/etc/docker/daemon.json <<'JSON'
{
  "data-root": "/home/docker-data"
}
JSON

systemctl daemon-reload
systemctl enable --now docker

if id sms >/dev/null 2>&1; then
  usermod -aG docker sms
fi

docker --version
docker compose version
docker info --format 'DockerRootDir={{.DockerRootDir}}'
