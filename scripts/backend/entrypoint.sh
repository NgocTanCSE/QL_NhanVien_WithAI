#!/bin/sh
# Entrypoint for Backend
# If docker-compose provides a command, run it directly.
if [ "$#" -gt 0 ]; then
	exec "$@"
fi

# Default flow when no custom command is provided.
set -e

echo "Running Prisma generate (shared schema)..."
npm run db:generate --workspace=@repo/db

echo "Running Prisma migrations/sync (shared schema)..."
npm run db:push --workspace=@repo/db -- --accept-data-loss

if [ "${RUN_SEED:-false}" = "true" ]; then
  echo "Running database seed..."
  npm run seed || echo "Seed completed with warnings (data may already exist)"
fi

echo "Starting NestJS in development mode..."
exec npm run dev
