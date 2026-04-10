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

# Set reasonable memory limit for Node.js build (2GB)
ENV NODE_OPTIONS="--max-old-space-size=384"
ENV NEXT_TELEMETRY_DISABLED=1

# Install dependencies WITHOUT lockfile to save RAM (Nuclear option for 512MB RAM)
RUN npm install --no-package-lock --no-audit --no-fund --loglevel=error

COPY --from=builder /app/out/full/ .
COPY turbo.json turbo.json

# Build the frontend next.js app
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npx turbo run build --filter=@repo/frontend...

FROM base AS runner
WORKDIR /app

# Non-root user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
USER nextjs

# Set runtime environment variables
ENV NODE_ENV production
ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

# Copy ONLY standalone output and static files
COPY --from=installer --chown=nextjs:nodejs /app/apps/frontend/.next/standalone ./
COPY --from=installer --chown=nextjs:nodejs /app/apps/frontend/.next/static ./apps/frontend/.next/static
COPY --from=installer --chown=nextjs:nodejs /app/apps/frontend/public ./apps/frontend/public

# Start the optimized server
# Use a flexible start command that finds the server.js file
CMD find . -name server.js -exec node {} \;
