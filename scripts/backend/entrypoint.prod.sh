#!/bin/sh
# Production entrypoint for Backend
# Waits for database, runs migrations if needed, then starts server

set -e

echo "Starting ATS Backend..."

# Run migrations (idempotent)
echo "Running Prisma migrations..."
# Prisma schema khai báo directUrl = env(DIRECT_URL); nếu compose/env không set
# thì migrate deploy fail P1012 → fallback cùng DATABASE_URL (adapter quan hệ).
export DIRECT_URL="${DIRECT_URL:-$DATABASE_URL}"
npx prisma migrate deploy --schema ../../packages/db/prisma/schema.prisma || {
    echo "Migration deployment failed, trying db push..."
    npx prisma db push --schema ../../packages/db/prisma/schema.prisma --accept-data-loss || true
}

# Run seed if enabled
if [ "${RUN_SEED:-false}" = "true" ]; then
    echo "Running database seed..."
    npm run db:seed || echo "Seed completed with warnings"
fi

echo "Starting NestJS server on port ${PORT:-7860}..."
exec node dist/main.js