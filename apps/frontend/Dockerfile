FROM node:20-slim AS base

FROM base AS builder
RUN apt-get update && apt-get install -y openssl python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN npm install -g turbo
COPY package*.json ./
COPY apps/frontend/package*.json ./apps/frontend/
COPY packages/shared-types/package*.json ./packages/shared-types/

RUN npm ci --prefer-offline --no-audit --no-fund --loglevel=error

COPY . .
RUN npx prisma generate --schema packages/db/prisma/schema.prisma 2>/dev/null || true
RUN npx turbo run build --filter=@repo/frontend...

FROM base AS runner
WORKDIR /app

# Non-root user for security
RUN groupadd -g 1001 nodejs
RUN useradd -u 1001 -g nodejs -m -s /bin/bash nextjs
USER nextjs

# Set runtime environment variables
ENV NODE_ENV=production
ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

# Copy standalone output from builder
COPY --from=builder --chown=nextjs:nodejs /app/apps/frontend/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/frontend/.next/static ./public/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/frontend/public ./public

# Start the server
CMD node server.js