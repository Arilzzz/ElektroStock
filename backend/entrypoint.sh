#!/bin/sh
set -e

echo "[entrypoint] Running database migrations..."
php artisan migrate --force

echo "[entrypoint] Running database seeders..."
php artisan db:seed --force

echo "[entrypoint] Creating storage symlink..."
php artisan storage:link --force

echo "[entrypoint] Starting FrankenPHP server..."
exec frankenphp php-server -r public/ --listen "0.0.0.0:${PORT:-10000}"
