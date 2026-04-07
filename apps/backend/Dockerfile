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
# Activate pnpm for maximum memory efficiency (Monorepo standard)
RUN corepack enable && corepack prepare pnpm@latest --activate

# Set strict memory limit for Node.js (Render Free Tier 512MB)
ENV NODE_OPTIONS="--max-old-space-size=384"

# Install dependencies using pnpm (much lighter than npm)
RUN pnpm install --no-frozen-lockfile --no-audit --prefer-offline

# Build the project and its dependencies
COPY --from=builder /app/out/full/ .
COPY turbo.json turbo.json

# Generate prisma client before build
RUN npx prisma generate --schema=packages/db/prisma/schema.prisma
RUN npx turbo run build --filter=@repo/backend...

FROM base AS runner
WORKDIR /app

# Non-root user
RUN addgroup --system --gid 1001 nestjs
RUN adduser --system --uid 1001 nestjs
USER nestjs

COPY --from=installer /app .

CMD ["node", "apps/backend/dist/main.js"]
