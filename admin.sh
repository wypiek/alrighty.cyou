#!/bin/sh
# Gives out Owner, Verified, Staff and Developer. Run it without anything after it to see how.
set -e
cd "$(dirname "$0")"
off() { echo "The site isn't running. Start it with: docker compose up -d" >&2; exit 1; }
if command -v docker >/dev/null 2>&1; then
  if made=$(docker compose ps -aq web 2>&1); then
    if [ -n "$made" ]; then
      [ -n "$(docker compose ps -q --status running web)" ] || off
      exec docker compose exec -T web node --no-warnings scripts/admin.ts "$@"
    fi
  elif [ ! -d "${ALRIGHTY_DATA:-data}" ]; then
    echo "$made" >&2
    echo "Couldn't ask Docker. Try again with sudo." >&2
    exit 1
  fi
fi
# Not in Docker: the site runs straight from this folder.
[ -d "${ALRIGHTY_DATA:-data}" ] || off
exec node --no-warnings scripts/admin.ts "$@"
