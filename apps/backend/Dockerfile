FROM node:20-slim AS base

FROM base AS builder
# Install build essentials for native modules
RUN apt-get update && apt-get install -y openssl python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN npm install -g turbo
COPY package*.json ./
COPY apps/backend/package*.json ./apps/backend/
COPY packages/db/package*.json ./packages/db/
COPY packages/shared-types/package*.json ./packages/shared-types/
RUN npm ci --prefer-offline --no-audit --no-fund --loglevel=error
COPY . .
RUN npx prisma generate --schema packages/db/prisma/schema.prisma
RUN cd apps/backend && npm run build

FROM base AS installer
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY .gitignore .gitignore
COPY --from=builder /app/out/json/ .
ENV NODE_OPTIONS="--max-old-space-size=300"
RUN npm install --no-package-lock --no-audit --no-fund --loglevel=error
COPY --from=builder /app/out/full/ .
COPY turbo.json turbo.json
WORKDIR /app/apps/backend
RUN npm run build

FROM base AS runner
RUN apt-get update && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# Non-root user for compatibility
RUN groupadd -g 1000 backend && \
    useradd -u 1000 -g backend -m -s /bin/bash backend
ENV HOME=/home/backend

COPY --from=installer --chown=backend:backend /app .
RUN mkdir -p /app/storage/uploads && chown -R backend:backend /app/storage

# Copy production entrypoint and make it executable
COPY --chown=backend:backend apps/backend/entrypoint.prod.sh /app/apps/backend/entrypoint.prod.sh
RUN chmod +x /app/apps/backend/entrypoint.prod.sh

WORKDIR /app/apps/backend
USER backend

# Use entrypoint script for migrations, then start server
CMD /app/apps/backend/entrypoint.prod.sh