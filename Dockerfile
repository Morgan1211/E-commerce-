# ─────────────────────────────────────────────────────────────────────────────
# Morgan Deals — production image (2 build stages)
#
#   docker build -t morgan-deals .
#   docker run -p 3000:3000 -v morgan-data:/app/data --env-file .env.production morgan-deals
#
# Requires Node 22.5+ for the built-in `node:sqlite` module.
# The database lives in /app/data — mount a volume there or every deploy resets it.
#
# Kept to two stages on purpose: free container tiers (SnapDeploy Small, 512 MB)
# reject Dockerfiles with more than two. Note that the build itself still peaks
# around 1 GB RSS, so those tiers need a prebuilt image (see
# .github/workflows/docker-publish.yml) rather than building in place.
# ─────────────────────────────────────────────────────────────────────────────

# ── stage 1: install dependencies and build ─────────────────────────────────
FROM node:22-bookworm-slim AS builder
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1 \
    BUILD_STANDALONE=true

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# NEXT_PUBLIC_* values are inlined into the client bundle at build time, so the
# public URL has to be known here as well as at runtime.
ARG NEXT_PUBLIC_SITE_URL="http://localhost:3000"
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL

RUN npm run build

# ── stage 2: runtime ───────────────────────────────────────────────────────
FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_PATH=/app/data/morgan-deals.db

RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs nextjs \
 && mkdir -p /app/data && chown -R nextjs:nodejs /app/data

# Standalone server + static assets + product photography
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Seed + helper scripts (optional but handy from `docker exec`)
COPY --from=builder --chown=nextjs:nodejs /app/scripts ./scripts

# The entrypoint runs briefly as root to chown the data directory (volumes and
# bind mounts arrive root-owned), then drops to `nextjs` via setpriv.
COPY --chmod=0755 docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

EXPOSE 3000
VOLUME ["/app/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["node", "server.js"]
