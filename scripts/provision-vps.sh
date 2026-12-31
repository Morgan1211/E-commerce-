#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Morgan Deals — one-shot bootstrap for a fresh Ubuntu 22.04 / 24.04 server.
#
# Works on any free-tier VM (Oracle Cloud Always Free, GCP e2-micro, AWS,
# Hetzner, DigitalOcean…). Re-running it is safe: it pulls, rebuilds and
# restarts rather than duplicating anything.
#
#   sudo bash scripts/provision-vps.sh yourdomain.com
#   sudo bash scripts/provision-vps.sh 203.0.113.10      # no domain yet → plain HTTP
#
# What it does
#   1. installs Caddy, UFW and Node 22 (≥22.5 for node:sqlite)
#   2. adds swap on small (1 GB) VMs so the build doesn't OOM
#   3. creates a system user, clones the repo, builds it
#   4. writes /srv/morgan/.env.production from a template (chmod 600)
#   5. installs a hardened systemd unit and a Caddy vhost with automatic HTTPS
#   6. opens 22/80/443 — including the base-chain iptables rules Oracle Cloud
#      images ship with, which silently swallow traffic UFW thinks is allowed
#   7. waits for /api/health to answer
# ─────────────────────────────────────────────────────────────────────────────
set -Eeuo pipefail

DOMAIN="${1:-}"
REPO_URL="${REPO_URL:-https://github.com/Morgan1211/E-commerce-.git}"
BRANCH="${BRANCH:-main}"
APP_USER="${APP_USER:-morgan}"
APP_DIR="${APP_DIR:-/srv/morgan}"
APP_PORT="${APP_PORT:-3000}"
NODE_MAJOR="${NODE_MAJOR:-22}"

log() { printf '\n\033[1;33m▸ %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

[[ ${EUID} -eq 0 ]] || die "Run as root: sudo bash $0 ${DOMAIN:-yourdomain.com}"

if [[ -n "${DOMAIN}" && ! "${DOMAIN}" =~ ^[0-9.]+$ ]]; then
  SITE_URL="https://${DOMAIN}"
else
  SITE_URL="http://${DOMAIN:-localhost}"
fi

# ── 1. Base packages ────────────────────────────────────────────────────────
log "Installing base packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl git ca-certificates gnupg ufw debian-keyring debian-archive-keyring apt-transport-https

if ! command -v caddy >/dev/null 2>&1; then
  log "Installing Caddy"
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
    | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
    > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -qq && apt-get install -y -qq caddy
fi

# ── 2. Node 22 ──────────────────────────────────────────────────────────────
NODE_OK=0
if command -v node >/dev/null 2>&1; then
  CURRENT="$(node -p 'process.versions.node')"
  if [[ "$(printf '%s\n22.5.0\n' "${CURRENT}" | sort -V | head -1)" == "22.5.0" ]]; then NODE_OK=1; fi
fi
if [[ ${NODE_OK} -eq 0 ]]; then
  log "Installing Node ${NODE_MAJOR} (need ≥22.5 for node:sqlite)"
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
  apt-get install -y -qq nodejs
fi
log "Node $(node -v) · npm $(npm -v)"

# ── 3. Swap (1 GB VMs can't build Next.js without it) ──────────────────────
if ! swapon --show | grep -q .; then
  MEM_MB=$(awk '/MemTotal/ {printf "%d", $2/1024}' /proc/meminfo)
  if [[ ${MEM_MB} -lt 2048 ]]; then
    log "Adding 2 GB swap (VM has ${MEM_MB} MB RAM)"
    fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
    chmod 600 /swapfile && mkswap -q /swapfile && swapon /swapfile
    grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi
fi

# ── 4. App user + code ─────────────────────────────────────────────────────
if ! id "${APP_USER}" >/dev/null 2>&1; then
  log "Creating system user ${APP_USER}"
  adduser --system --group --home "${APP_DIR}" --disabled-login "${APP_USER}"
fi
mkdir -p "${APP_DIR}"
chown -R "${APP_USER}:${APP_USER}" "${APP_DIR}"

as_app() { sudo -u "${APP_USER}" -H bash -lc "cd '${APP_DIR}' && $*"; }

if [[ -d "${APP_DIR}/.git" ]]; then
  log "Updating existing checkout"
  as_app "git fetch --quiet origin && git checkout --quiet '${BRANCH}' && git reset --hard --quiet 'origin/${BRANCH}'"
else
  log "Cloning ${REPO_URL} (${BRANCH})"
  sudo -u "${APP_USER}" -H git clone --branch "${BRANCH}" --depth 1 "${REPO_URL}" "${APP_DIR}"
fi

# ── 5. Environment file ────────────────────────────────────────────────────
if [[ "${SITE_URL}" == https://* ]]; then COOKIE_SECURE=true; else COOKIE_SECURE=false; fi
ENV_FILE="${APP_DIR}/.env.production"
if [[ ! -f "${ENV_FILE}" ]]; then
  log "Writing ${ENV_FILE} — FILL IN THE SECRETS BEFORE GOING LIVE"
  cat > "${ENV_FILE}" <<ENV
NODE_ENV=production
PORT=${APP_PORT}
HOSTNAME=127.0.0.1
# http:// (bare IP) works for staging: COOKIE_SECURE=false keeps the session
# cookie usable so logins succeed. Switch to https:// as soon as DNS is ready
# (re-run this script — it rebuilds and sets COOKIE_SECURE=true).
NEXT_PUBLIC_SITE_URL=${SITE_URL}
COOKIE_SECURE=${COOKIE_SECURE}
APP_SECRET=$(head -c 48 /dev/urandom | base64 | tr -d '\n')
DATABASE_PATH=${APP_DIR}/data/morgan-deals.db

PAYMENT_PROVIDER=hubtel
HUBTEL_CLIENT_ID=
HUBTEL_CLIENT_SECRET=
HUBTEL_MERCHANT_ACCOUNT=
HUBTEL_DISBURSEMENT_ACCOUNT=
HUBTEL_BASE_URL=https://rmp.sandbox.hubtel.com
HUBTEL_CHECKOUT_BASE_URL=https://payproxyapi.hubtel.com
HUBTEL_STATUS_BASE_URL=https://api-txnstatus.hubtel.com
HUBTEL_CALLBACK_URL=${SITE_URL}/api/payments/hubtel/callback
HUBTEL_FORCE_SIMULATOR=false

DELIVERY_PROVIDER=ako
AKO_API_KEY=
AKO_API_SECRET=
AKO_BASE_URL=https://api.ako.africa/v1
AKO_WEBHOOK_SECRET=
ENV
  chown "${APP_USER}:${APP_USER}" "${ENV_FILE}"
  chmod 600 "${ENV_FILE}"
else
  log "Keeping existing ${ENV_FILE}"
fi

# ── 6. Build ───────────────────────────────────────────────────────────────
log "Installing dependencies and building (this takes a few minutes on 1 vCPU)"
as_app "npm ci --no-audit --no-fund"
as_app "set -a && . '${ENV_FILE}' && set +a && npm run build"
mkdir -p "${APP_DIR}/data" && chown -R "${APP_USER}:${APP_USER}" "${APP_DIR}/data"

# ── 7. systemd ─────────────────────────────────────────────────────────────
log "Installing systemd unit"
cat > /etc/systemd/system/morgan-deals.service <<UNIT
[Unit]
Description=Morgan Deals storefront + admin
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=${APP_USER}
Group=${APP_USER}
WorkingDirectory=${APP_DIR}
EnvironmentFile=${ENV_FILE}
ExecStart=/usr/bin/node node_modules/next/dist/bin/next start -p ${APP_PORT} -H 127.0.0.1
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ReadWritePaths=${APP_DIR}/data ${APP_DIR}/.next

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now morgan-deals

# ── 8. Caddy vhost ────────────────────────────────────────────────────────
log "Configuring Caddy"
CADDY_SITE="${DOMAIN:-:80}"
if [[ -z "${DOMAIN}" || "${DOMAIN}" =~ ^[0-9.]+$ ]]; then CADDY_SITE=":80"; fi
cat > /etc/caddy/Caddyfile <<CADDY
${CADDY_SITE} {
	encode zstd gzip

	@static path /_next/static/* /images/*
	header @static Cache-Control "public, max-age=31536000, immutable"

	reverse_proxy 127.0.0.1:${APP_PORT}

	log {
		output stdout
		format console
	}
}
CADDY
systemctl reload caddy || systemctl restart caddy

# ── 9. Firewall ───────────────────────────────────────────────────────────
if command -v ufw >/dev/null 2>&1; then
  log "Opening 22/80/443"
  ufw allow OpenSSH >/dev/null 2>&1 || true
  ufw allow 80/tcp >/dev/null 2>&1 || true
  ufw allow 443/tcp >/dev/null 2>&1 || true
  ufw --force enable >/dev/null 2>&1 || true
fi

# ── 9b. Cloud images with their own packet filter (Oracle Cloud) ───────────
# Oracle's Ubuntu images ship /etc/iptables/rules.v4 with a catch-all REJECT at
# the end of INPUT, reloaded at boot by netfilter-persistent. UFW's chains are
# never consulted because that REJECT sits in the base chain, so 80/443 look
# "open" in the console yet time out. Insert explicit ACCEPTs ahead of it.
if command -v iptables >/dev/null 2>&1; then
  if iptables -S INPUT 2>/dev/null | grep -qE -- '-j (REJECT|DROP)'; then
    log "Base-chain firewall found (Oracle-style iptables) — allowing 22/80/443"
    for RULE_PORT in 22 80 443; do
      iptables -C INPUT -p tcp --dport "${RULE_PORT}" -j ACCEPT 2>/dev/null \
        || iptables -I INPUT 1 -p tcp --dport "${RULE_PORT}" -j ACCEPT 2>/dev/null || true
    done
    if command -v netfilter-persistent >/dev/null 2>&1; then
      netfilter-persistent save >/dev/null 2>&1 || true
    elif [[ -f /etc/iptables/rules.v4 ]]; then
      iptables-save > /etc/iptables/rules.v4 || true
    fi
    # Belt and braces: patch the on-disk ruleset so a reboot keeps the holes.
    if [[ -f /etc/iptables/rules.v4 ]] \
       && ! grep -q -- '-A INPUT -p tcp --dport 80 -j ACCEPT' /etc/iptables/rules.v4; then
      sed -i '/^-A INPUT -j REJECT/i -A INPUT -p tcp --dport 22 -j ACCEPT\n-A INPUT -p tcp --dport 80 -j ACCEPT\n-A INPUT -p tcp --dport 443 -j ACCEPT' \
        /etc/iptables/rules.v4 || true
    fi
  fi
  # RHEL/Oracle Linux images use firewalld instead of ufw
  if systemctl is-active --quiet firewalld 2>/dev/null; then
    log "firewalld is active — opening ssh/http/https"
    for SVC in ssh http https; do firewall-cmd --permanent --add-service="${SVC}" >/dev/null 2>&1 || true; done
    firewall-cmd --reload >/dev/null 2>&1 || true
  fi
fi

# ── 10. Health check ──────────────────────────────────────────────────────
log "Waiting for the app to answer /api/health"
for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:${APP_PORT}/api/health" >/dev/null 2>&1; then
    HEALTH="$(curl -fsS "http://127.0.0.1:${APP_PORT}/api/health")"
    log "Healthy: ${HEALTH}"
    break
  fi
  sleep 2
done

cat <<DONE

────────────────────────────────────────────────────────────────────────
 Morgan Deals is running on this server.

   URL          ${SITE_URL}
   App root     ${APP_DIR}
   Env file     ${ENV_FILE}   (chmod 600 — add your Hubtel/Ako keys here)
   Database     ${APP_DIR}/data/morgan-deals.db
   Service      systemctl status morgan-deals   ·   journalctl -u morgan-deals -f

 Still unreachable from outside? On Oracle Cloud the VCN security list must
 also allow TCP 80 and 443 (Networking → VCN → Security Lists → Add Ingress).
 See docs/DEPLOY-ORACLE.md for the click-by-click.

 Next steps
   1. Edit ${ENV_FILE} and paste your Hubtel + Ako credentials.
      Set HUBTEL_BASE_URL=https://rmp.hubtel.com for LIVE payments.
   2. systemctl restart morgan-deals
   3. Rotate the demo passwords:
        cd ${APP_DIR} && sudo -u ${APP_USER} npm run user:password admin@morgandeals.com 'new-password'
   4. Register the webhooks with each partner:
        ${SITE_URL}/api/payments/hubtel/callback
        ${SITE_URL}/api/webhooks/delivery/ako
   5. Daily backups:
        echo "15 2 * * * cd ${APP_DIR} && npm run db:backup /var/backups/morgan" | crontab -u ${APP_USER} -

 Redeploy later with:  sudo bash ${APP_DIR}/scripts/provision-vps.sh ${DOMAIN}
────────────────────────────────────────────────────────────────────────
DONE
