#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Serve Morgan Deals publicly from *this* machine — no port forwarding, no VM,
# no card. Builds if needed, starts the production server, then exposes it over
# HTTPS with whichever tunnel is installed.
#
#   ./scripts/serve-public.sh                 # auto-detect: tailscale → cloudflared
#   ./scripts/serve-public.sh funnel          # force Tailscale Funnel (stable URL)
#   ./scripts/serve-public.sh cloudflared     # force Cloudflare quick tunnel (random URL)
#   ./scripts/serve-public.sh local           # no tunnel, just http://localhost:3000
#   PORT=8080 ./scripts/serve-public.sh       # different port
#   NO_BUILD=1 ./scripts/serve-public.sh      # reuse an existing .next build
#
# Ctrl-C stops the server and (for funnel) leaves the tunnel backgrounded off.
# ─────────────────────────────────────────────────────────────────────────────
set -Eeuo pipefail

MODE="${1:-auto}"
PORT="${PORT:-3000}"
HOST="0.0.0.0"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

log() { printf '\n\033[1;33m▸ %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

# ── prerequisites ───────────────────────────────────────────────────────────
command -v node >/dev/null || die "Node.js not found. Install Node 22+ (https://nodejs.org) first."
NODE_V="$(node -p 'process.versions.node')"
if [ "$(printf '%s\n22.5.0\n' "$NODE_V" | sort -V | head -1)" != "22.5.0" ]; then
  die "Node $NODE_V is too old — the app needs ≥22.5 for node:sqlite."
fi
log "Node $NODE_V"

if [ ! -d node_modules ]; then
  log "Installing dependencies"
  npm ci --no-audit --no-fund
fi

if [ "${NO_BUILD:-0}" != "1" ] && { [ ! -f .next/BUILD_ID ] || [ "${FORCE_BUILD:-0}" = "1" ]; }; then
  log "Building for production (this takes a couple of minutes)"
  npm run build
fi

# ── server ──────────────────────────────────────────────────────────────────
log "Starting server on ${HOST}:${PORT}"
npx next start -p "$PORT" -H "$HOST" >/tmp/morgan-serve.log 2>&1 &
SERVER_PID=$!
cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
  if [ "${TUNNEL_UP:-0}" = "1" ] && command -v tailscale >/dev/null 2>&1; then
    echo "(funnel left running — stop it with: sudo tailscale funnel --https=443 off)" >&2
  fi
}
trap cleanup EXIT INT TERM

for _ in $(seq 1 60); do
  if curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then break; fi
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "--- server log ---" >&2; tail -30 /tmp/morgan-serve.log >&2
    die "Server exited during startup"
  fi
  sleep 1
done
curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1 \
  || die "Server did not become healthy — see /tmp/morgan-serve.log"
log "Healthy: http://localhost:${PORT}/"

# ── tunnel ──────────────────────────────────────────────────────────────────
pick_mode() {
  case "$MODE" in
    funnel|cloudflared|local) echo "$MODE" ;;
    auto)
      if command -v tailscale >/dev/null 2>&1; then echo funnel
      elif command -v cloudflared >/dev/null 2>&1; then echo cloudflared
      else echo none; fi ;;
    *) die "Unknown mode '$MODE' (use funnel|cloudflared|local)" ;;
  esac
}

CHOSEN="$(pick_mode)"

case "$CHOSEN" in
  funnel)
    command -v tailscale >/dev/null || die "tailscale not installed — see docs/DEPLOY-NOCARD.md"
    log "Publishing with Tailscale Funnel (stable HTTPS hostname)"
    if ! sudo -n true 2>/dev/null; then
      log "Funnel needs root; you may be prompted for your password"
    fi
    sudo tailscale funnel --bg "$PORT" || die "tailscale funnel failed — run 'tailscale funnel status'"
    TUNNEL_UP=1
    sudo tailscale funnel status || true
    cat <<EOF

  Public URL is the https://<machine>.<tailnet>.ts.net address printed above.
  It stays the same across restarts. Turn it off with:
      sudo tailscale funnel --https=443 off
EOF
    ;;
  cloudflared)
    command -v cloudflared >/dev/null || die "cloudflared not installed — see docs/DEPLOY-NOCARD.md"
    log "Publishing with a Cloudflare quick tunnel (URL is printed below and is temporary)"
    echo "  (Ctrl-C stops both the tunnel and the app)"
    cloudflared tunnel --url "http://localhost:${PORT}"
    ;;
  local)
    log "No tunnel requested — open http://localhost:${PORT}/"
    echo "  Ctrl-C to stop."
    wait "$SERVER_PID"
    ;;
  none)
    log "No tunnel found. The app is running at http://localhost:${PORT}/"
    cat <<'EOF'
  To get a public HTTPS URL without a card, install one of:
    Tailscale (stable URL)   https://tailscale.com/download   → then: sudo tailscale funnel --bg 3000
    cloudflared (temporary)  https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
  See docs/DEPLOY-NOCARD.md for the full walkthrough.
EOF
    wait "$SERVER_PID"
    ;;
esac
