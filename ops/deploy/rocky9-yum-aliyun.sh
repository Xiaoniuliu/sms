#!/usr/bin/env bash
set -euo pipefail

backup="/etc/yum.repos.d.bak-$(date +%Y%m%d-%H%M%S)"
cp -a /etc/yum.repos.d "$backup"
echo "backup=$backup"

for file in /etc/yum.repos.d/*.repo; do
  [ -f "$file" ] || continue
  sed -i \
    -e 's|^mirrorlist=|#mirrorlist=|g' \
    -e 's|^#baseurl=http://dl.rockylinux.org/$contentdir|baseurl=https://mirrors.aliyun.com/rockylinux|g' \
    -e 's|^baseurl=http://dl.rockylinux.org/$contentdir|baseurl=https://mirrors.aliyun.com/rockylinux|g' \
    -e 's|^#baseurl=https://dl.rockylinux.org/$contentdir|baseurl=https://mirrors.aliyun.com/rockylinux|g' \
    -e 's|^baseurl=https://dl.rockylinux.org/$contentdir|baseurl=https://mirrors.aliyun.com/rockylinux|g' \
    "$file"
done

grep -R "^baseurl=" /etc/yum.repos.d/*.repo | head -20
dnf clean all
dnf makecache --refresh
dnf repolist
