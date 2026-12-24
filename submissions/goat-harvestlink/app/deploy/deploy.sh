#!/usr/bin/env bash
# Runs on the VPS. Usage: ./deploy.sh staging|production <commit>
# Using an earlier commit again is the rollback: its image already exists.
set -euo pipefail
cd "$(dirname "$0")"

target="${1:-}"; version="${2:-}"
[[ "$target" =~ ^(staging|production)$ && "$version" =~ ^[0-9a-f]{40}$ ]] \
  || { echo "Usage: ./deploy.sh staging|production <40-character commit>"; exit 1; }

key="${target^^}_VERSION"
previous="$(sed -n "s/^${key}=//p" .env)"

start() {
  sed -i "s/^${key}=.*/${key}=$1/" .env
  docker compose up -d --no-deps --no-build --wait --wait-timeout 90 "$target"
}

if ! docker image inspect "harvestlink:${target}-${version}" >/dev/null 2>&1; then
  if [[ ! -d "releases/$version" ]]; then
    mkdir -p "releases/.new"
    tar -xzf "incoming/$version.tar.gz" -C "releases/.new"
    mv "releases/.new" "releases/$version"
  fi
  env "$key=$version" docker compose build "$target"
fi

if start "$version"; then
  echo "$(date -u +%FT%TZ) $target $version (was ${previous:-none})" | tee -a deployments.log
else
  docker compose logs --tail 50 "$target"
  echo "The new version is not healthy."
  if [[ -n "$previous" ]]; then start "$previous"; echo "Restored $previous."; fi
  exit 1
fi
