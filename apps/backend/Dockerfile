FROM node:20-slim AS base

FROM base AS builder
# Install build essentials for native modules
RUN apt-get update && apt-get install -y openssl python3 make g++ && rm -rf /var/lib/apt/lists/*
# Set working directory
WORKDIR /app
RUN npm install -g turbo
COPY . .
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
RUN apt-get update && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# Set environment variables for Hugging Face compatibility
ENV PORT=7860
ENV NODE_OPTIONS="--max-old-space-size=400"
EXPOSE 7860

# Non-root user (Hugging Face uses UID 1000)
RUN groupadd -g 1000 nestjs && \
    useradd -u 1000 -g nestjs -m -s /bin/bash nestjs

# Set home directory for the user
ENV HOME=/home/nestjs

# Copy with correct ownership
COPY --from=installer --chown=nestjs:nestjs /app .

# Pre-create storage directory and ensure permissions
RUN mkdir -p /app/storage/uploads && chown -R nestjs:nestjs /app/storage

# Switch to backend directory for startup
WORKDIR /app/apps/backend

# Switch to non-root user
USER nestjs

# Start the application server with automatic database sync on Port 7860
CMD npx prisma migrate deploy --schema ../../packages/db/prisma/schema.prisma && npm run db:seed && node dist/main.js
