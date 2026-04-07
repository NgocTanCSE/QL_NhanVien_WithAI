FROM node:20-alpine AS base

# ... Similar Turborepo pipeline for frontend
FROM base AS builder
RUN apk add --no-cache libc6-compat
RUN apk update
WORKDIR /app
RUN npm install -g turbo
COPY . .
RUN turbo prune @repo/frontend --docker

FROM base AS installer
RUN apk add --no-cache libc6-compat
RUN apk update
WORKDIR /app

# Activate pnpm for maximum memory efficiency (Monorepo standard)
RUN corepack enable && corepack prepare pnpm@latest --activate

# Set strict memory limit for Node.js (Render Free Tier 512MB)
ENV NODE_OPTIONS="--max-old-space-size=384"

# Install dependencies using pnpm (much lighter than npm)
RUN pnpm install --no-frozen-lockfile --no-audit --prefer-offline

COPY --from=builder /app/out/full/ .
COPY turbo.json turbo.json

# Build the frontend next.js app
RUN npx turbo run build --filter=@repo/frontend...

FROM base AS runner
WORKDIR /app

# Non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
USER nextjs

COPY --from=installer /app/apps/frontend/next.config.mjs .
COPY --from=installer /app/apps/frontend/package.json .

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=installer --chown=nextjs:nodejs /app/apps/frontend/.next/standalone ./
COPY --from=installer --chown=nextjs:nodejs /app/apps/frontend/.next/static ./apps/frontend/.next/static
COPY --from=installer --chown=nextjs:nodejs /app/apps/frontend/public ./apps/frontend/public

CMD node apps/frontend/server.js
