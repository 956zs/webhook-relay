FROM oven/bun:1 AS base

# Install dependencies for API
FROM base AS api-deps
WORKDIR /app
COPY apps/api/package.json ./apps/api/
COPY packages/shared/package.json ./packages/shared/
COPY package.json bun.lock* ./
RUN cd apps/api && bun install --frozen-lockfile

# Install dependencies for Web
FROM base AS web-deps
WORKDIR /app
COPY apps/web/package.json ./apps/web/
COPY package.json bun.lock* ./
RUN cd apps/web && bun install --frozen-lockfile

# Build Web
FROM base AS web-builder
WORKDIR /app
COPY --from=web-deps /app/node_modules ./node_modules
COPY --from=web-deps /app/apps/web/node_modules ./apps/web/node_modules
COPY apps/web ./apps/web
COPY packages/shared ./packages/shared
ENV NEXT_TELEMETRY_DISABLED=1
RUN cd apps/web && bun run build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

# Copy API
COPY --from=api-deps /app/apps/api/node_modules ./apps/api/node_modules
COPY apps/api ./apps/api
COPY packages/shared ./packages/shared

# Copy built Next.js app
COPY --from=web-builder /app/apps/web/.next/standalone ./apps/web
COPY --from=web-builder /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=web-builder /app/apps/web/public ./apps/web/public

# Create data directory
RUN mkdir -p /app/data

# Start script
COPY <<EOF /app/start.sh
#!/bin/bash
cd /app/apps/api && bun run src/index.ts &
cd /app/apps/web && node server.js &
wait
EOF
RUN chmod +x /app/start.sh

EXPOSE 3000 3001

CMD ["/app/start.sh"]
