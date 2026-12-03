FROM node:20-slim AS base

FROM base AS builder
# Install build essentials for native modules
RUN apt-get update && apt-get install -y openssl python3 make g++ && rm -rf /var/lib/apt/lists/*
# Set working directory
WORKDIR /app

# Install turbo globally for build
RUN npm install -g turbo
COPY package*.json ./
COPY apps/backend/package*.json ./apps/backend/
COPY packages/db/package*.json ./packages/db/
COPY packages/shared-types/package*.json ./packages/shared-types/

# Install dependencies for building
RUN npm ci --prefer-offline --no-audit --no-fund --loglevel=error

# Copy source before build (kept after npm ci so dependency layer stays cached)
COPY . .

# Build backend before pruning
RUN cd apps/backend && npm run build
RUN npx prisma generate --schema packages/db/prisma/schema.prisma

# Prune to get only backend dependencies for Docker layer caching
RUN turbo prune @repo/backend --docker

# Add lockfile and package.json's of isolated subworkspace
FROM base AS installer
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# First install dependencies (as they change less often)
COPY .gitignore .gitignore
COPY --from=builder /app/out/json/ .
# Set absolute minimum memory limit for Node.js
ENV NODE_OPTIONS="--max-old-space-size=300"

# Install dependencies
RUN npm install --no-package-lock --no-audit --no-fund --loglevel=error

# Build the project
COPY --from=builder /app/out/full/ .
COPY turbo.json turbo.json

# Generate prisma client and build directly
WORKDIR /app/apps/backend
RUN npx prisma generate --schema ../../packages/db/prisma/schema.prisma
RUN npm run build

FROM base AS runner
RUN apt-get update && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# Non-root user for Hugging Face runtime compatibility (uses UID 1000)
RUN (getent group node >/dev/null && groupmod -n backend node || groupadd -g 1000 backend) && \
    (getent passwd node >/dev/null && usermod -l backend -d /home/backend node || useradd -u 1000 -g backend -m -s /bin/bash backend) && \
    mkdir -p /home/backend && chown -R backend:backend /home/backend

# Set home directory for the user
ENV HOME=/home/backend

# Copy with correct ownership
COPY --from=installer --chown=backend:backend /app .

# Pre-create storage directory and ensure permissions
RUN mkdir -p /app/storage/uploads && chown -R backend:backend /app/storage

# Switch to backend directory for startup
WORKDIR /app/apps/backend

# Switch to non-root user
USER backend

# Start the application server (migrations handled by docker-compose entrypoint)
CMD node dist/main.js