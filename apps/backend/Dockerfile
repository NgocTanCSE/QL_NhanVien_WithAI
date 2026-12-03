FROM node:20-slim AS base

FROM base AS builder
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
RUN npx turbo run build --filter=@repo/backend...
# Prune to produce out/json and out/full consumed by the installer stage
RUN npx turbo prune @repo/backend --docker

FROM base AS installer
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY .gitignore .gitignore
COPY --from=builder /app/out/json/ .
ENV NODE_OPTIONS="--max-old-space-size=300"
RUN npm install --no-package-lock --no-audit --no-fund --loglevel=error
COPY --from=builder /app/out/full/ .
COPY turbo.json turbo.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/db ./packages/db
COPY --from=builder /app/apps/backend ./apps/backend

FROM base AS runner
RUN apt-get update && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

RUN (getent group node >/dev/null && groupmod -n backend node || groupadd -g 1000 backend) && \
    (getent passwd node >/dev/null && usermod -l backend -d /home/backend node || useradd -u 1000 -g backend -m -s /bin/bash backend) && \
    mkdir -p /home/backend && chown -R backend:backend /home/backend
ENV HOME=/home/backend

COPY --from=installer --chown=backend:backend /app .
RUN mkdir -p /app/storage/uploads && chown -R backend:backend /app/storage

COPY --chown=backend:backend scripts/backend/entrypoint.prod.sh /app/scripts/backend/entrypoint.prod.sh
RUN chmod +x /app/scripts/backend/entrypoint.prod.sh

WORKDIR /app/apps/backend
USER backend

CMD /app/scripts/backend/entrypoint.prod.sh