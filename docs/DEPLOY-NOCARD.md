# Hosting Morgan Deals with no card and no cloud console

For when account signup is the blocker, not the app. Every option here is **free
and needs no credit card**. Ordered by how much they actually behave like a server.

| Option | Real disk? | Stable URL? | Needs your PC on? | Best for |
| --- | --- | --- | --- | --- |
| **Tailscale Funnel** | ✅ your own disk | ✅ `https://<machine>.<tailnet>.ts.net` | Yes | **Use this.** Real store, real orders, shareable link |
| **Cloudflare quick tunnel** | ✅ your own disk | ❌ random `*.trycloudflare.com` each start | Yes | Instant demo, one-off webhook test |
| **SnapDeploy** | ❌ files lost on sleep/redeploy | ✅ `https://<name>.containers.snapdeploy.app` | No | Clickable demo of a **prebuilt** image (see Option C) |
| **Render Free** | ❌ no disk on free | ✅ `*.onrender.com` | No | Same as above; 750 h/month |
| **blitz.cloud** | ⚠️ 10 GB, unverified per-app | ✅ `*.prod.page` | No | Experimental |

Why the disk matters: this app keeps **all** orders, users and settings in a
single SQLite file. On a sleeping/stateless host that file is recreated from the
seed data on every wake — you get a fresh demo storefront, never a real one.

Card-free options that *would* be perfect (GCP e2-micro, Fly.io Free) are in
[`DEPLOY.md`](DEPLOY.md) and [`DEPLOY-FLY.md`](DEPLOY-FLY.md); both need a card.

---

## Option A — Tailscale Funnel (recommended, free forever)

Publishes a port on **your** machine to the public internet over HTTPS with a
**stable hostname**. No router changes, no public IP, no card. Personal plan: up
to 6 users, unlimited devices.

**1. Install Tailscale** on the machine that will host the app (a spare laptop,
a desktop, or the Linux box at your server IP):

```bash
curl -fsSL https://tailscale.com/install.sh | sh     # Linux
# macOS / Windows: https://tailscale.com/download
```

**2. Join your tailnet and enable Funnel**

```bash
sudo tailscale up
sudo tailscale funnel --bg 3000     # first run opens an approval page in the browser
sudo tailscale funnel status        # must say "Funnel on"
```

You'll get `https://<machine-name>.<your-tailnet>.ts.net` — it survives reboots
and restarts, and the certificate is real (Let's Encrypt, via Tailscale).

**3. Run the app** (builds if needed, starts the server, checks health, publishes)

```bash
git clone https://github.com/Morgan1211/E-commerce-.git
cd E-commerce-
./scripts/serve-public.sh funnel
```

That script is what does the work — `PORT`, `NO_BUILD`, `FORCE_BUILD` env vars
change its behaviour; `./scripts/serve-public.sh local` runs it without a tunnel.

**4. Keep it up across reboots** (Linux):

```bash
# app
sudo tee /etc/systemd/system/morgan-deals.service >/dev/null <<'EOF'
[Unit]
Description=Morgan Deals
After=network-online.target
[Service]
User=%i
WorkingDirectory=/home/USER/E-commerce-
ExecStart=/usr/bin/npx next start -p 3000 -H 0.0.0.0
Restart=always
[Install]
WantedBy=multi-user.target
EOF
sudo systemctl enable --now morgan-deals     # replace %i/User with your login

# funnel state is remembered by Tailscale; confirm after reboot with:
sudo tailscale funnel status
```

> ⚠️ Funnel is for demos and small traffic — Tailscale applies non-configurable
> bandwidth limits, and it only listens on ports 443/8443/10000 (443 is used
> automatically). It's fine for a shop with a handful of concurrent visitors, not
> for a launch day.

---

## Option B — Cloudflare quick tunnel (30 seconds, throwaway URL)

```bash
# install once (Linux)
curl -fsSL https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 \
  -o /usr/local/bin/cloudflared && chmod +x /usr/local/bin/cloudflared

./scripts/serve-public.sh cloudflared
```

The URL (`https://<random>.trycloudflare.com`) is printed in the output and dies
when you stop the tunnel. Good for a two-minute demo or receiving one Hubtel
callback. A *stable* Cloudflare URL needs a named tunnel, which needs a domain
whose DNS is on Cloudflare — DuckDNS doesn't qualify, so use Funnel instead.

---

## Option C — SnapDeploy / blitz.cloud (no card, no local machine)

Free container hosts that take a Docker image. Two catches, both measured rather
than guessed:

| Catch | Detail |
| --- | --- |
| **Dockerfile stages** | SnapDeploy Small allows **2 stages**. The Dockerfile in this repo is now exactly 2 — that error is gone. |
| **Build memory** | 512 MB. Building this app peaks at **~1.06 GB RSS** here, so SnapDeploy will OOM-kill the build even at 2 stages. |

So the workaround is to **deploy a prebuilt image** — the build runs on GitHub's
runners (16 GB, free for public repos), the container host only pulls and runs it.

**1. Let GitHub build it.** `.github/workflows/docker-publish.yml` publishes on
every push to `main`:

```
ghcr.io/<your-github-username>/morgan-deals:latest
```

Make the package public: repo → **Packages → morgan-deals → Package settings →
Change visibility → Public**. (A trailing hyphen in the repo name is not a legal
image name, which is why the workflow pins the name explicitly.)

**2. Deploy the image** at https://snapdeploy.dev → *New container → Public image*
→ paste `ghcr.io/<user>/morgan-deals:latest`. No build step, no stage limit.

**3. Environment variables** (dashboard → Environment):

```ini
NODE_ENV=production
PORT=3000
HOSTNAME=0.0.0.0
DATABASE_PATH=/app/data/morgan-deals.db
COOKIE_SECURE=true
NEXT_PUBLIC_SITE_URL=https://<name>.containers.snapdeploy.app
APP_SECRET=<openssl rand -base64 48>
# plus HUBTEL_* and AKO_* from .env.example
```

**4. Deploy.** First visit takes 60–90 s if it was asleep.

Free limits: 4 containers, 512 MB / 0.25 vCPU each, 100 container-hours/month,
sleeps after 15 min idle, woken only by a browser visit — webhooks and cron pings
do **not** wake it.

> **Still demo-only.** `/app/data` is container-local: every sleep or redeploy
> re-seeds the database. Orders, users and settings written by a visitor do not
> survive. For a shop that keeps its data, use Option A (real disk) or a VM.

`blitz.cloud` works the same way: free, no card, 5 apps, 10 GB storage, sleeps
after 30 min, images must be `linux/amd64` (the workflow builds amd64).

---

## If a card ever works, in one line each

| Host | Why bother | Command |
| --- | --- | --- |
| **Fly.io Free** | $0 (512 MB + 1 GB volume = $3.84 inside the $5 allowance), always-on, TLS, no VM | `fly deploy --ha=false` — see [DEPLOY-FLY.md](DEPLOY-FLY.md) |
| **GCP e2-micro** | Free *forever*, real VM, 30 GB disk | `sudo bash scripts/provision-vps.sh <domain>` — see [DEPLOY.md](DEPLOY.md) §2 |

Both are strictly better than the options above: no home PC to keep awake, and
webhooks land on a machine that never sleeps.

---

## Straight answers

- **Can I keep using `morgandeals.duckdns.org`?** Yes, if it points at a machine
  you control *and* that machine accepts inbound 80/443 (port-forward on your
  router, or a box you rent). With Funnel you'd instead use the `.ts.net` name —
  DuckDNS can't CNAME to it, so pick one.
- **Will orders survive a restart?** On Funnel/tunnels: yes, they're in
  `data/morgan-deals.db` on your disk. On SnapDeploy/Render free: no.
- **Are payments real?** The Hubtel integration is wired; sandbox mode works
  without any public URL. Live mode needs a callback URL that is always reachable
  — that means Funnel with the PC on, or a real VM.
