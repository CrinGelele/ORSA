#!/bin/sh
set -e

echo "Applying migrations..."
python manage.py migrate --noinput

echo "Collecting static files..."
python manage.py collectstatic --noinput

echo "Starting Uvicorn (ASGI)..."
exec uvicorn config.asgi:application \
  --host 0.0.0.0 \
  --port "${PORT:-8080}" \
  --workers "${UVICORN_WORKERS:-1}" \
  --proxy-headers \
  --forwarded-allow-ips='*'
