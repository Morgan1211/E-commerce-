# Deploying Morgan Deals

Morgan Deals is a standard Next.js 15 **Node.js server** app with a SQLite database on
local disk. That single fact decides everything below:

- it needs a **long-running Node process** (not a static host, not a per-request sandbox),
- it needs a **persistent, writable disk** for `data/morgan-deals.db`,
- it needs **Node ≥ 22.5** (the built-in `node:sqlite` module),
- it needs a **public HTTPS URL** so Hubtel and Ako can call the webhooks.

Any VPS, Railway, Render, Fly.io, Hetzner, DigitalOcean, or a Docker host satisfies all
four. Vercel/Netlify serverless does **not** (see [the Vercel note](#appendix-a-why-not-vercel--netlify-with-sqlite)).

---

## 0. Before you deploy (5 minutes)

```bash
# 1. Fresh secrets for production
openssl rand -base64 48        # → APP_SECRET

# 2. Build once locally to be sure the tree is clean
npm ci && npm run typecheck && npm run build
```

Decide these three values now:

| Variable | Example | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://morgandeals.com` | No trailing slash. Used for webhooks, sitemap, metadata. |
| `COOKIE_SECURE` | `true` | Session cookie `Secure` flag. Omit to auto-detect from the site URL; set `false` for `http://` staging (bare IP before DNS). |
| `APP_SECRET` | 48-byte random string | Changing it later invalidates all sessions. |
| `DATABASE_PATH` | `/app/data/morgan-deals.db` | Must live on the persistent volume. |

> **Never** commit `.env.local` or paste secrets into the repo — it is already gitignored,
> and the platform's env-var panel is the right home for them.

---

## Free hosting — what actually works

The app needs a **disk that survives restarts**. That single requirement eliminates most
"free" PaaS tiers:

| Host | Free tier | Persistent disk? | Verdict |
| --- | --- | --- | --- |
| **Oracle Cloud Always Free** | 4 ARM cores / 24 GB RAM / 200 GB disk, forever | ✅ | **Best free option.** Needs a card for identity verification (not charged). |
| **Google Cloud e2-micro** | 1 always-free micro VM (us-central1/1/1), 30 GB disk | ✅ | Good, but 1 GB RAM → the bootstrap script adds swap. |
| **AWS Free Tier** | t3.micro for 12 months | ✅ | Free only for a year. |
| Railway | ~$5 trial credit, then usage-based | ✅ volumes | Cheap, not free. |
| Render | free web service | ❌ no disk on free | Database wiped on every deploy/restart — **don't**. |
| Koyeb / Netlify / Vercel free | free | ❌ | No writable disk, no long-running process. |
| **Fly.io Free** | $5 of usage/month (card) | ✅ volumes (≤5 GB) | **Best no-sysadmin option.** 512 MB + 1 GB volume = $3.84 → $0. [Guide](DEPLOY-FLY.md) |

So, ranked by how much can go wrong:

1. **[Fly.io Free](DEPLOY-FLY.md)** — $0, always-on, TLS and disk handled. No VM to patch,
   no firewall to misconfigure. Card needed for the $5 allowance.
2. **Oracle Cloud Always Free** — the most resources for free ([walkthrough](DEPLOY-ORACLE.md)),
   but you own the VCN, the iptables rules and the capacity lottery.
3. **GCP e2-micro** — free forever, US-only regions, 1 GB RAM (the bootstrap adds swap).

All three run the same app; only the first skips the OS entirely.

**No card, no account?** See [`DEPLOY-NOCARD.md`](DEPLOY-NOCARD.md) — Tailscale Funnel
publishes the app from a machine you already own at a stable HTTPS URL, Cloudflare quick
tunnels give a throwaway one, and SnapDeploy hosts the Dockerfile with no card at all.

### One command

On a fresh Ubuntu 22.04/24.04 VM, as root:

```bash
curl -fsSL https://raw.githubusercontent.com/Morgan1211/E-commerce-/main/scripts/provision-vps.sh -o provision.sh
sudo bash provision.sh morgandeals.com      # your domain, or the VM's public IP
```

It installs Node 22 + Caddy + UFW, adds swap on 1 GB VMs, creates the `morgan` user, clones
the repo, writes `/srv/morgan/.env.production` (chmod 600, with a freshly generated
`APP_SECRET`), builds, installs the systemd unit, configures HTTPS, opens 22/80/443 and waits
until `/api/health` answers. Re-run the same command any time to redeploy.

### Oracle Cloud Always Free — the click path

> Full walkthrough with the console screenshots-worth of detail, the cloud-init
> bootstrap and the two-firewall trap: **[DEPLOY-ORACLE.md](DEPLOY-ORACLE.md)**.

1. Sign up at `cloud.oracle.com` → **Always Free** resources only.
2. **Compute → Instances → Create**: shape **VM.Standard.A1.Flex** (ARM), 1–4 OCPU,
   6–24 GB RAM, image **Canonical Ubuntu 24.04**, 50 GB boot volume.
3. Download the SSH key, then add an **ingress rule** for TCP 80 and 443 in the default
   security list (Oracle blocks them by default — the app will be unreachable otherwise).
4. Reserve a **public IP**, point your domain's `A` record at it.
5. SSH in and run the bootstrap command above.

> ARM note: the app is pure JavaScript with no native modules, so the ARM shape needs no
> extra work.
>
> Two firewalls, not one: the VCN security list **and** the `REJECT` rules Oracle's Ubuntu
> images ship in `/etc/iptables/rules.v4`. The bootstrap script now inserts the ACCEPT rules
> for 22/80/443 ahead of that REJECT, so only the security list needs clicking.

### GCP e2-micro

Create an **e2-micro** in `us-central1` (always-free region), Ubuntu 24.04, 30 GB standard
disk, allow HTTP/HTTPS traffic, then run the bootstrap. The script detects < 2 GB RAM and
creates a 2 GB swap file so the Next.js build completes.

### No server at all?

This sandbox's dev server (the live preview you can open from the session) is a real running
instance — fine for demos and client review, but it is not a permanent home. For a
zero-infrastructure demo, `docker compose up` on any machine plus a
[Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)
(`cloudflared tunnel --url http://localhost:3000`) gives you a temporary public HTTPS URL in
one command — enough to test Hubtel callbacks before you commit to hosting.

## 1. Option A — a VPS with systemd + Caddy (cheapest, ~$5/mo)

Target: Ubuntu 24.04 on Hetzner/DigitalOcean/Contabo, DNS `A` record pointing at the box.

```bash
# ── On the server ───────────────────────────────────────────────────────────
adduser --system --group morgan
apt update && apt install -y curl git caddy

# Node 22 (needs ≥22.5 for node:sqlite)
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs
node -v   # expect v22.22.x or newer

# ── App ─────────────────────────────────────────────────────────────────────
mkdir -p /srv/morgan && chown morgan:morgan /srv/morgan
su morgan -s /bin/bash
git clone https://github.com/Morgan1211/E-commerce-.git /srv/morgan
cd /srv/morgan && git checkout main
npm ci --omit=dev=false
npm run build
```

Create `/srv/morgan/.env.production` (owned by `morgan`, `chmod 600`):

```bash
NODE_ENV=production
PORT=3000
HOSTNAME=127.0.0.1
NEXT_PUBLIC_SITE_URL=https://morgandeals.com
APP_SECRET=<openssl rand -base64 48>
DATABASE_PATH=/srv/morgan/data/morgan-deals.db

PAYMENT_PROVIDER=hubtel
HUBTEL_CLIENT_ID=...
HUBTEL_CLIENT_SECRET=...
HUBTEL_MERCHANT_ACCOUNT=2017294
HUBTEL_DISBURSEMENT_ACCOUNT=2017295
HUBTEL_BASE_URL=https://rmp.hubtel.com              # LIVE host — not sandbox
HUBTEL_CHECKOUT_BASE_URL=https://payproxyapi.hubtel.com
HUBTEL_STATUS_BASE_URL=https://api-txnstatus.hubtel.com
HUBTEL_CALLBACK_URL=https://morgandeals.com/api/payments/hubtel/callback
HUBTEL_FORCE_SIMULATOR=false

DELIVERY_PROVIDER=ako
AKO_API_KEY=...
AKO_API_SECRET=...
AKO_BASE_URL=https://api.ako.africa/v1
AKO_WEBHOOK_SECRET=...
```

The service — `/etc/systemd/system/morgan-deals.service`:

```ini
[Unit]
Description=Morgan Deals
After=network.target

[Service]
Type=simple
User=morgan
Group=morgan
WorkingDirectory=/srv/morgan
EnvironmentFile=/srv/morgan/.env.production
ExecStart=/usr/bin/node node_modules/next/dist/bin/next start -p 3000 -H 127.0.0.1
Restart=always
RestartSec=5
# harden a little
NoNewPrivileges=true
PrivateTmp=true
ReadWritePaths=/srv/morgan/data

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload && systemctl enable --now morgan-deals
journalctl -u morgan-deals -f          # watch it boot and self-seed the database
```

The database is created and seeded automatically on first request — 12 categories,
36 products, 28 demo orders.

TLS with Caddy — `/etc/caddy/Caddyfile`:

```
morgandeals.com {
    encode zstd gzip
    @static path /_next/static/* /images/*
    header @static Cache-Control "public, max-age=31536000, immutable"
    reverse_proxy 127.0.0.1:3000
}
```

```bash
systemctl reload caddy     # Caddy fetches the certificate automatically
curl -s https://morgandeals.com/api/health | jq
```

Deploys from then on:

```bash
cd /srv/morgan && git pull && npm ci && npm run build && systemctl restart morgan-deals
```

---

## 2. Option B — Railway / Render (git push deploys, persistent volume)

Both platforms run a Node process with a mounted disk, which is exactly what this app needs.

**Railway**

1. New Project → Deploy from repo → branch `main`.
2. Settings → **Volumes** → add a volume mounted at `/app/data`.
3. Variables: everything from the block above, with
   `DATABASE_PATH=/app/data/morgan-deals.db` and `NEXT_PUBLIC_SITE_URL=https://<your-domain>`.
4. Build: `npm ci && npm run build` · Start: `npm run start`.
5. Settings → Networking → Generate domain, then point `NEXT_PUBLIC_SITE_URL` at it and redeploy.

**Render** — note the free plan has **no disk**, so you must be on a paid instance type for
storage to persist (build/start settings are otherwise identical).

1. New → Web Service → repo, runtime **Node 22**, build `npm ci && npm run build`,
   start `npm run start`.
2. Add a **Disk** named `morgan-data`, mount path `/app/data`, size 1 GB.
3. Health check path: `/api/health`.
4. Add the same environment variables, then set
   `HUBTEL_CALLBACK_URL=https://<service>.onrender.com/api/payments/hubtel/callback`.

**Fly.io** works too — `fly launch`, then add a volume:

```bash
fly volumes create morgan_data --size 1
fly secrets set APP_SECRET=... NEXT_PUBLIC_SITE_URL=https://morgan-deals.fly.dev ...
# in fly.toml:
#   [mounts] source = "morgan_data" destination = "/data"
#   [env]   DATABASE_PATH = "/data/morgan-deals.db"
fly deploy
```

---

## 3. Option C — Docker (any host, including the VPS from Option A)

```bash
git clone https://github.com/Morgan1211/E-commerce-.git && cd E-commerce-
cp .env.example .env.production      # fill in real values
echo "DOMAIN=morgandeals.com" >> .env.production

docker compose up -d --build
docker compose logs -f app
```

The compose file starts the app behind Caddy (automatic HTTPS) and keeps the database on
the `morgan-data` volume. Without compose:

```bash
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://morgandeals.com -t morgan-deals .

Or skip building locally — `.github/workflows/docker-publish.yml` publishes the same image to
`ghcr.io/<owner>/morgan-deals:latest` on every push to `main`, which is what free container
hosts need (they cap build memory below what the Next.js build requires).
docker run -d --name morgan \
  -p 3000:3000 \
  -v morgan-data:/app/data \
  --env-file .env.production \
  --restart unless-stopped \
  morgan-deals
```

Backups inside the container:

```bash
docker exec morgan node scripts/backup-db.mjs /app/data/backups
```

---

## 4. First-run configuration (do these once the site is up)

1. **Sign in and change the demo passwords.** The seeded accounts are public knowledge:

   ```bash
   npm run user:password admin@morgandeals.com 'a-long-unique-password'
   npm run user:password manager@morgandeals.com '...'
   npm run user:password staff@morgandeals.com '...'
   ```

   Then delete or suspend any account you don't need from **Admin → Team & roles**.

2. **Admin → Store settings** — support email/phone, store address (it becomes the Ako
   pickup point), delivery fees, free-shipping threshold, announcement bar.

3. **Admin → Integrations** — paste live Hubtel and Ako credentials (or set them as env
   vars; env wins and the screen tells you so). Then press **Test connection** for both.
   You want `Hubtel live API reached` and `Ako live API reached`.

4. **Register the webhooks** with each partner:

   | Partner | URL |
   | --- | --- |
   | Hubtel | `https://<domain>/api/payments/hubtel/callback` |
   | Ako | `https://<domain>/api/webhooks/delivery/ako` |

   Store Ako's signing secret as `AKO_WEBHOOK_SECRET`; the endpoint verifies
   `x-ako-signature` and rejects unsigned calls in production.

5. **Run one real low-value order end to end** — pay by MoMo, then approve it in the
   Hubtel dashboard, then dispatch it from **Admin → Orders** and watch the webhook move
   it to `DELIVERED`. Refund it to prove the disbursement path.

6. **Delete the seeded demo data** when you're ready to trade:

   ```bash
   npm run db:reset   # wipes everything; re-seeds the catalogue on next boot
   ```

   For a clean-but-populated start, delete only orders/payments/reviews:

   ```bash
   sqlite3 data/morgan-deals.db "DELETE FROM order_items; DELETE FROM orders; DELETE FROM payments; DELETE FROM deliveries; DELETE FROM delivery_events; DELETE FROM order_events; DELETE FROM reviews; VACUUM;"
   ```

---

## 5. Operating it

**Health check** — `GET /api/health` returns `{ok, uptimeSeconds, database, node}` and 503
when the database can't answer. Point UptimeRobot/Better Stack at it.

**Backups** — `VACUUM INTO` while live, keeps the last 14:

```bash
npm run db:backup /var/backups/morgan
# cron: daily at 02:15
# 15 2 * * * cd /srv/morgan && npm run db:backup /var/backups/morgan >> /var/log/morgan-backup.log 2>&1
```

Restore: stop the service, copy the chosen `.db` to `DATABASE_PATH`, start it again.

**Logs** — `journalctl -u morgan-deals -f` (VPS) or the platform log viewer (Railway/Render).
Partner failures are logged with their endpoint, status and message, and payments record the
exact reason in `payments.message`.

**Scaling** — run **one** instance. SQLite is a single file on one disk, and the partner
circuit breaker is per-process; horizontal scaling needs the Postgres swap (see Appendix B).

---

## 6. Go-live checklist

- [ ] `NEXT_PUBLIC_SITE_URL` is the real domain, HTTPS only
- [ ] `APP_SECRET` is a fresh random value, not the repo default
- [ ] Demo passwords rotated; unused accounts suspended
- [ ] Hubtel hosts point at **live** (`rmp.hubtel.com`), not sandbox
- [ ] `HUBTEL_FORCE_SIMULATOR=false`
- [ ] Test connection passes for Hubtel **and** Ako
- [ ] Hubtel callback + Ako webhook registered with the public HTTPS URLs
- [ ] A real minimum-value order paid, dispatched, delivered and refunded
- [ ] `/api/health` monitored; daily `db:backup` cron installed
- [ ] `robots.txt` + `sitemap.xml` reachable (both are generated)
- [ ] Email: without SMTP configured, password resets print the link to the server log only —
      wire a provider (e.g. Resend/Postmark) before opening self-service signup

---

## Appendix A — why not Vercel/Netlify with SQLite

Serverless functions get an ephemeral, read-only filesystem. `node:sqlite` would write
`data/morgan-deals.db` into a container that is thrown away on the next request, so orders
and accounts would silently vanish. Vercel also has no long-running process for the circuit
breaker. Use it only after moving the data layer off the filesystem (Appendix B).

## Appendix B — swapping SQLite for Postgres/Turso

All SQL lives in `src/lib/services/*` plus `src/lib/db/index.ts`; there are no queries in
components. To move:

1. `npm i pg` (or `@libsql/client` for Turso), create `src/lib/db/index.ts` around a pool,
   and make `query`/`queryOne`/`execute`/`transaction` async.
2. Convert the `?` placeholders to `$1, $2, …` and `datetime('now')` to `now()`.
3. Map the columns in `src/lib/db/schema.ts` (`TEXT` → `timestamptz`, `INTEGER` → `bigint`/`boolean`).
4. Add `await` wherever those helpers are used (the service layer is the only place).
5. Then serverless hosting becomes viable — but keep in mind the circuit breaker and any
   in-process rate limiting are per-instance.

## Appendix C — environment reference

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | yes | Canonical URL: metadata, sitemap, webhooks, return URLs |
| `APP_SECRET` | yes | Signs session JWTs (≥32 chars) |
| `DATABASE_PATH` | recommended | Absolute path on the persistent disk |
| `HUBTEL_CLIENT_ID` / `_SECRET` | yes (live) | API ID + secret key |
| `HUBTEL_MERCHANT_ACCOUNT` | yes (live) | Collection account |
| `HUBTEL_DISBURSEMENT_ACCOUNT` | for refunds | Payout account |
| `HUBTEL_BASE_URL` | yes (live) | Receive-money + disburse host |
| `HUBTEL_CHECKOUT_BASE_URL` | yes (live) | Hosted checkout host |
| `HUBTEL_STATUS_BASE_URL` | yes (live) | Transaction status host |
| `HUBTEL_CALLBACK_URL` | recommended | Explicit callback (else derived from the site URL) |
| `HUBTEL_FORCE_SIMULATOR` | no | `true` keeps the simulator even with keys |
| `AKO_API_KEY` / `_SECRET` | yes (live) | Rider dispatch credentials |
| `AKO_BASE_URL` | no | Defaults to `https://api.ako.africa/v1` |
| `AKO_WEBHOOK_SECRET` | recommended | Verifies inbound delivery webhooks |
| `SMTP_*` | no | Transactional email; logs to console when unset |
