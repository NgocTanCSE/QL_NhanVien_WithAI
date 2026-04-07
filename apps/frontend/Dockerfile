FROM node:20-slim AS base

# ... Similar Turborepo pipeline for frontend
FROM base AS builder
RUN apt-get update && apt-get install -y openssl python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN npm install -g turbo
COPY . .
RUN turbo prune @repo/frontend --docker

FROM base AS installer
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# First install dependencies (as they change less often)
COPY .gitignore .gitignore
COPY --from=builder /app/out/json/ .

# Set absolute minimum memory limit for Node.js
ENV NODE_OPTIONS="--max-old-space-size=300"

# Install dependencies WITHOUT lockfile to save RAM (Nuclear option for 512MB RAM)
RUN npm install --no-package-lock --no-audit --no-fund --loglevel=error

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

COPY --from=installer /app/apps/frontend/next.config.ts .
COPY --from=installer /app/apps/frontend/package.json .

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=installer --chown=nextjs:nodejs /app/apps/frontend/.next/standalone ./
COPY --from=installer --chown=nextjs:nodejs /app/apps/frontend/.next/static ./apps/frontend/.next/static
COPY --from=installer --chown=nextjs:nodejs /app/apps/frontend/public ./apps/frontend/public

# Ensure Next.js listens on all interfaces
ENV HOSTNAME "0.0.0.0"
ENV PORT 3000

CMD ["node", "server.js"]
