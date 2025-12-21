FROM oven/bun:1 AS base

# Install all dependencies
FROM base AS deps
WORKDIR /app
COPY package.json bun.lock* ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/
RUN bun install

# Build Web
FROM base AS web-builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN cd apps/web && bun run build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

# Create non-root user for security
RUN groupadd --system --gid 1001 nodejs && \
    useradd --system --uid 1001 --gid nodejs appuser

# Copy dependencies
COPY --from=deps /app/node_modules ./node_modules

# Copy API source
COPY apps/api ./apps/api
COPY packages/shared ./packages/shared

# Copy built Next.js app
COPY --from=web-builder /app/apps/web/.next/standalone ./apps/web
COPY --from=web-builder /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=web-builder /app/apps/web/public ./apps/web/public

# Create data directory with correct permissions
RUN mkdir -p /app/data && chown -R appuser:nodejs /app

# Start script
COPY <<EOF /app/start.sh
#!/bin/bash
cd /app/apps/api && bun run src/index.ts &
cd /app/apps/web && node server.js &
wait
EOF
RUN chmod +x /app/start.sh

# Switch to non-root user
USER appuser

EXPOSE 3000 3001

CMD ["/app/start.sh"]
