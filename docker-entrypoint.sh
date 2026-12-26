#!/bin/sh
set -eu

COMMON_ARGS="--dir=/pb/pb_data --publicDir=/pb/pb_public --migrationsDir=/pb/pb_migrations --hooksDir=/pb/pb_hooks --indexFallback=true --hooksWatch=false"

if [ -n "${APP_DOMAIN:-}" ]; then
  # PocketBase automatically enables Let's Encrypt HTTPS on :443 and redirects :80 -> :443
  # when one or more domain names are passed to `serve`.
  # shellcheck disable=SC2086
  exec /pb/pocketbase serve ${APP_DOMAIN} ${COMMON_ARGS} "$@"
else
  PORT="${PORT:-80}"
  # Fallback to plain HTTP when APP_DOMAIN is not set (e.g. IP-only or local testing).
  # shellcheck disable=SC2086
  exec /pb/pocketbase serve --http="0.0.0.0:${PORT}" ${COMMON_ARGS} "$@"
fi
