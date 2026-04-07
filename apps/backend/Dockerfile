FROM node:20-alpine AS base

FROM base AS builder
# Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
RUN apk add --no-cache libc6-compat
RUN apk update
# Set working directory
WORKDIR /app
RUN npm install -g turbo
COPY . .
RUN turbo prune @repo/backend --docker

# Add lockfile and package.json's of isolated subworkspace
FROM base AS installer
RUN apk add --no-cache libc6-compat
RUN apk update
WORKDIR /app

# First install dependencies (as they change less often)
COPY .gitignore .gitignore
COPY --from=builder /app/out/json/ .
# Set absolute minimum memory limit for Node.js
ENV NODE_OPTIONS="--max-old-space-size=300"

# Install dependencies WITHOUT lockfile to save RAM (Nuclear option for 512MB RAM)
RUN npm install --no-package-lock --no-audit --no-fund --loglevel=error

# Build the project and its dependencies
COPY --from=builder /app/out/full/ .
COPY turbo.json turbo.json

# Generate prisma client and build directly (Bypassing turbo for reliability)
WORKDIR /app/apps/backend
RUN npx prisma generate --schema ../../packages/db/prisma/schema.prisma
RUN npm run build

FROM base AS runner
WORKDIR /app

# Non-root user
RUN addgroup --system --gid 1001 nestjs
RUN adduser --system --uid 1001 nestjs

# Set permissions for storage and app
RUN mkdir -p /app/storage/uploads && chown -R nestjs:nestjs /app
USER nestjs

COPY --from=installer /app .

CMD ["node", "apps/backend/dist/apps/backend/src/main.js"]
