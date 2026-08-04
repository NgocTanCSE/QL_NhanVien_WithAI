FROM node:20-slim AS base

FROM base AS builder
RUN apt-get update && apt-get install -y openssl python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN npm install -g turbo
COPY package*.json ./
COPY apps/api/package*.json ./apps/api/
COPY packages/shared-types/package*.json ./packages/shared-types/

RUN npm ci --prefer-offline --no-audit --no-fund --loglevel=error

COPY . .
RUN npx prisma generate --schema packages/db/prisma/schema.prisma 2>/dev/null || true
RUN npx turbo run build --filter=@repo/api...

FROM base AS installer
WORKDIR /app

COPY .gitignore .gitignore
COPY --from=builder /app/out/json/ .
ENV NODE_OPTIONS="--max-old-space-size=300"
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm install --no-package-lock --no-audit --no-fund --loglevel=error

COPY --from=builder /app/out/full/ .
COPY turbo.json turbo.json

FROM base AS runner
WORKDIR /app

# Non-root user for security
RUN groupadd -g 1001 nodejs
RUN useradd -u 1001 -g nodejs -m -s /bin/bash nextjs
USER nextjs

ENV NODE_ENV=production
ENV PORT 3001
ENV HOSTNAME "0.0.0.0"

# Copy standalone output from builder
COPY --from=installer --chown=nextjs:nodejs /app/apps/api/.next/standalone ./
COPY --from=installer --chown=nextjs:nodejs /app/apps/api/.next/static ./public/static
COPY --from=installer --chown=nextjs:nodejs /app/apps/api/public ./public

CMD node server.js