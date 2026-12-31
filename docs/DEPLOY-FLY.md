# Deploying Morgan Deals on Fly.io

The pragmatic alternative to a free VPS. Fly hands you a **container, a persistent
volume and TLS** with no capacity roulette, no OS to patch, and no firewall to
misconfigure — which is exactly what kept biting on Oracle.

**Cost: $0 on the Free plan** (checked December 2026): a `shared-cpu-1x` machine
with 512 MB is **$3.69/month** and a 1 GB volume is **$0.15/month**, so **$3.84**
sits inside the **$5 of monthly usage** the Free plan covers. Add a card to
unlock the $5; without one you get a one-time $1 credit that expires in 7 days.

> ⚠️ The cliff: cross $5 in a month and Fly moves the org to Developer billed
> **from the first cent for the whole month**. Stay on one 512 MB machine and one
> 1 GB volume and you have ~$1.16 of headroom. Always `fly deploy --ha=false` —
> the default creates **two** machines and doubles compute.

---

## Why not the other free tiers

| Option | Verdict for this app |
| --- | --- |
| **Fly.io Free** | ✅ Chosen. Always-on, real volume, $3.84 inside $5 |
| Render Free | ❌ 512 MB, **spins down after 15 min**, and *no persistent disk* — SQLite is wiped |
| Railway | ❌ Only a 30-day $5 trial, then $1/month |
| Koyeb Free | ❌ Scales to zero after an hour, no volume |
| Vercel / Netlify | ❌ Serverless only; no long-lived server, no disk (see `DEPLOY.md` Appendix A) |
| GCP e2-micro | ✅ Also free forever (1 GB / 30 GB disk) but needs card and a US region — see `DEPLOY.md` |
| Oracle Always Free | ⚠️ Free and capable, but capacity and network setup are the pain you just hit |

---

## 1. Install flyctl and sign in

```bash
curl -L https://fly.io/install.sh | sh      # macOS/Linux
fly auth signup                             # or: fly auth login
fly billing show                             # confirms the plan + card status
```

A card is required for the $5/month allowance. Fly charges nothing while usage
stays under it.

## 2. Create the app and the volume

The repo already ships [`fly.toml`](../fly.toml) — you only need a unique name.

```bash
cd /path/to/E-commerce-
fly apps create morgan-deals-gh        # must be globally unique
```

Edit `app = "..."` in `fly.toml` to the name you just created, then create the
volume **in the same region**:

```bash
fly volumes create morgan_data --size 1 --region jnb
```

`jnb` is Johannesburg (closest to Ghana). `mad`, `cdg` or `fra` are fine too — but
the volume and the machine must share a region.

## 3. Set the secrets

Nothing sensitive goes in `fly.toml`. Use secrets (encrypted, injected at runtime):

```bash
fly secrets set \
  APP_SECRET="$(openssl rand -base64 48)" \
  NEXT_PUBLIC_SITE_URL="https://morgan-deals-gh.fly.dev" \
  HUBTEL_CLIENT_ID=... \
  HUBTEL_CLIENT_SECRET=... \
  HUBTEL_MERCHANT_ACCOUNT=... \
  HUBTEL_DISBURSEMENT_ACCOUNT=... \
  HUBTEL_BASE_URL="https://rmp.sandbox.hubtel.com" \
  HUBTEL_CHECKOUT_BASE_URL="https://payproxyapi.hubtel.com" \
  HUBTEL_STATUS_BASE_URL="https://api-txnstatus.hubtel.com" \
  HUBTEL_CALLBACK_URL="https://morgan-deals-gh.fly.dev/api/payments/hubtel/callback" \
  HUBTEL_FORCE_SIMULATOR=false \
  AKO_API_KEY=... \
  AKO_API_SECRET=... \
  AKO_BASE_URL="https://api.ako.africa/v1" \
  AKO_WEBHOOK_SECRET=...
```

## 4. Deploy

```bash
fly deploy --ha=false
```

`--ha=false` is not optional if you care about the $5 ceiling: without it Fly
starts a second machine.

First boot creates the schema and seeds 36 products / 12 categories / demo users
automatically — an empty volume is expected and fine.

```bash
fly status
fly logs
curl -s https://morgan-deals-gh.fly.dev/api/health
```

## 5. Attach `morgandeals.duckdns.org`

Fly terminates TLS, so this is just DNS + one command.

```bash
fly ips list                       # note the shared IPv4 (free) and IPv6
fly certs add morgandeals.duckdns.org
```

DuckDNS only does `A` records: set `morgandeals` → the **shared IPv4** shown
above, then:

```bash
fly certs show morgandeals.duckdns.org     # wait for "Issued"
```

Because `NEXT_PUBLIC_SITE_URL` is baked in at build time, redeploy once so links,
metadata and the `HUBTEL_CALLBACK_URL` match the new host:

```bash
# in fly.toml -> [build.args] NEXT_PUBLIC_SITE_URL = "https://morgandeals.duckdns.org"
fly secrets set NEXT_PUBLIC_SITE_URL="https://morgandeals.duckdns.org" \
  HUBTEL_CALLBACK_URL="https://morgandeals.duckdns.org/api/payments/hubtel/callback"
fly deploy --ha=false
```

## 6. Before anyone sees it

```bash
# rotate the demo credentials — these are public in the repo
fly ssh console -C "npm run user:password admin@morgandeals.com 'a-long-new-password'"
fly ssh console -C "npm run user:password manager@morgandeals.com 'another-long-one'"
fly ssh console -C "npm run user:password staff@morgandeals.com 'and-another'"

# back up the database to the volume (keeps 14)
fly ssh console -C "npm run db:backup /app/data/backups"

# pull a copy to your machine
fly sftp get /app/data/morgan-deals.db ./morgan-deals-$(date +%F).db
```

Register with each partner:

- Hubtel callback → `https://morgandeals.duckdns.org/api/payments/hubtel/callback`
- Ako webhook → `https://morgandeals.duckdns.org/api/webhooks/delivery/ako`

---

## Day-2 operations

| Task | Command |
| --- | --- |
| Deploy a change | `fly deploy --ha=false` |
| Live logs | `fly logs` |
| Shell in | `fly ssh console` |
| Restart | `fly apps restart <app>` |
| Scale RAM (costs more) | edit `[[vm]] memory` → `fly deploy --ha=false` |
| Volume snapshots | automatic daily, 5-day retention, first 10 GB free |
| Restore a snapshot | `fly volumes snapshots list <vol>` → `fly volumes create … --snapshot-id <id>` |
| Spend guard | `fly billing alerts set 5` |

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `SQLITE_CANTOPEN` / EACCES on boot | Volume mounted root-owned, app user couldn't write | Fixed in the image: `docker-entrypoint.sh` chowns `$DATABASE_PATH`'s dir then drops to `nextjs`. If you pinned an old image, redeploy |
| Health check fails, machine restarts | App crashing on start | `fly logs` — usually a missing secret or a bad `DATABASE_PATH` |
| Two machines appeared | `fly deploy` default HA | `fly deploy --ha=false`, then `fly scale count 1` |
| 402 / machines stopped | $5 allowance exhausted | `fly billing show`; reduce to 256 MB or move to a $5 Hobby-style plan |
| Cert stuck `Not verified` | DuckDNS record not updated yet | `dig +short morgandeals.duckdns.org` must equal `fly ips list` |
| Site loads but login bounces | `COOKIE_SECURE` vs scheme | `fly.toml` sets `true`; only for `https://` — for plain http staging set `false` and redeploy |
| Sudden whole-month charge | Crossed the $5 cliff | Check `fly billing usage`; stay on 1 machine × 512 MB × 1 GB volume |

---

## What Fly does *not* solve

- **Single machine = ~5 s downtime on deploy.** Fine here; Fly stops the old VM
  only after the new one passes its health check, but there is still a handover.
- **No free custom-domain IPv4.** Shared IPv4 is free; a **dedicated** IPv4 is
  $2/month and would break the $5 budget.
- **Egress from Africa/India is $0.12/GB** on paid usage — irrelevant under the
  allowance, but worth knowing before you serve a lot of product photography.
- If the card is the blocker (not the platform), the free path remains
  **GCP e2-micro** (`DEPLOY.md` §2) or **Cloudflare Tunnel** from a machine you
  already own — but neither survives your PC sleeping.
