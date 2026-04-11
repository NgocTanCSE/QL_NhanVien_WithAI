# Layered Architecture Migration

Target layers:
- database: `packages/db`
- backend-core: `apps/backend-core`
- api: `apps/api`
- frontend: `apps/frontend`
- ui-ux: `packages/ui`

## Current status
- `apps/backend` currently contains both API transport and business logic.
- `packages/db` is now the source of truth for Prisma schema, migrations, and seed.

## Migration phases
1. Stabilize runtime issues (auth headers, public endpoints, seed/migrate bootstrap).
2. Move Prisma schema/migrations/seed into `packages/db` as source of truth.
3. Extract business services from `apps/backend/src/modules/*/*.service.ts` into `apps/backend-core`.
4. Keep controllers/DTO/guards in `apps/api`; connect to backend-core via interfaces.
5. Point `apps/frontend` to `apps/api` only; keep visual system in `packages/ui`.

## First extraction candidates
- Jobs module
- Applications module
- Reports module

## Done in this step
- Added app skeletons: `apps/api`, `apps/backend-core`.
- Centralized schema/migrations/seed in `packages/db/prisma`.
- Updated backend and Docker commands to use `packages/db/prisma/schema.prisma`.
- Added migration to enforce unique constraints for `candidates.email` and `applications(candidateId, jobId)`.

## Operational note
- Run Prisma commands through shared schema path to avoid drift.
- Avoid editing `apps/backend/prisma/schema.prisma`; treat it as legacy until cleanup phase.
