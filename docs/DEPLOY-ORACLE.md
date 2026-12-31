# Deploying Morgan Deals on Oracle Cloud Always Free

Oracle's Always Free tier is the only widely-available free host that gives you a
**real VM with a persistent disk and a public IP that never expires** — the two
things a payments app needs and a sandbox preview can never provide. This guide
takes you from "no account" to "storefront answering on HTTPS".

Total time: **~25 minutes of clicking, 10 minutes of waiting**. Cost: **GH₵0**.

> If you only want to look at the UI, the static snapshots in
> `preview-snapshots/` and the Arena preview panel are faster. This page is for
> a link you can send someone tomorrow.

---

## What you actually get (and what it costs)

| Resource | Always Free allowance | Enough for Morgan Deals? |
| --- | --- | --- |
| Ampere A1 (Arm) compute | 4 OCPU + 24 GB RAM, shared across instances | Yes — 1 instance at 2 OCPU / 12 GB is plenty |
| AMD micro compute | 2 × `VM.Standard.E2.1.Micro` (1 GB RAM each) | Yes, with swap (the script adds it) |
| Block storage | 200 GB total | Yes — boot volume is 47 GB |
| Egress | 10 TB / month | Yes |
| Public IPv4 | Included while attached | Yes |

Verify the current numbers in the console under **Billing → Cost Management**
before you rely on them; Oracle adjusts these occasionally.

**Three things that catch people out**

1. **Always Free applies only in your *home region*.** You pick it at signup and
   cannot change it later (only by opening a new tenancy). Pick the region you
   will actually deploy in.
2. **A card is required** for identity verification — typically a temporary
   ~US$1 authorisation that is released. Oracle may also place a hold if you
   upgrade; staying on Always Free means nothing is charged.
3. **Arm capacity is often "out of host capacity"** in busy regions. That's not
   an error in your setup. Retry later, pick another availability domain, or
   fall back to the AMD micro shape (`VM.Standard.E2.1.Micro`), which is almost
   always available and is what this app was tested against.

---

## Step 1 — Sign up

1. Go to **https://www.oracle.com/cloud/free/** → *Start for free*.
2. Use a real email and your own name; the card check is automated but a
   mismatch between the name and card can block it.
3. **Home region** — nearest sensible options from Ghana:

   | Region | Code | Notes |
   | --- | --- | --- |
   | South Africa Central (Johannesburg) | `af-johannesburg-1` | closest to Ghana, newest — best Arm availability |
   | Germany Central (Frankfurt) | `eu-frankfurt-1` | busy; Arm capacity is hit-and-miss |
   | Netherlands Northwest (Amsterdam) | `eu-amsterdam-1` | similar |
   | UK South (London) | `uk-london-1` | similar |

   Latency from Kumasi is ~100 ms to Johannesburg and ~120–150 ms to Europe —
   both fine for this app, since Caddy serves static assets with long cache
   headers and the DB is local.

4. Confirm the email, wait for the "account ready" mail (minutes to a few hours).

---

## Step 2 — Make an SSH key

On your own machine, not the server:

```bash
ssh-keygen -t ed25519 -C "morgan-deals-oci" -f ~/.ssh/oci_morgan
cat ~/.ssh/oci_morgan.pub          # paste this into the console in step 3
```

Keep `~/.ssh/oci_morgan` private. You will not need a password anywhere.

---

## Step 3 — Create the instance

Console → **Compute → Instances → Create instance**.

| Field | Value |
| --- | --- |
| Name | `morgan-deals` |
| Compartment | your root compartment |
| Image | **Canonical Ubuntu 24.04** (or 22.04). *Do not* pick Oracle Linux unless you want to debug firewalld. |
| Shape | **Ampere → `VM.Standard.A1.Flex`**, 2 OCPU / 12 GB |
| — or fallback — | **AMD → `VM.Standard.E2.1.Micro`** (always free, 1 GB RAM) |
| Primary network | Create new VCN (defaults are fine) |
| Public IPv4 | **Assign a public IPv4 address** ✔ |
| SSH keys | Paste the contents of `~/.ssh/oci_morgan.pub` |
| Boot volume | leave at 47 GB (inside the 200 GB free pool) |

### Paste the bootstrap script

Expand **Show advanced options → Management → Cloud-init script** and paste the
entire contents of [`deploy/oracle-cloud-init.yaml`](../deploy/oracle-cloud-init.yaml).

That does the boring half for you on first boot: installs Node 22 + Caddy,
clones the repo to `/srv/morgan`, builds it, installs the systemd unit, opens the
in-instance firewall, and starts serving on **http://<public-ip>/**.

> Prefer to do it by hand? Skip the cloud-init paste. After the instance boots,
> `git clone` the repo yourself and run `sudo bash scripts/provision-vps.sh`.
> Same end state.

Click **Create**. The instance goes `PROVISIONING → RUNNING` in about a minute,
but the build inside keeps running for **5–10 minutes** on a small shape.

---

## Step 4 — Open the VCN ports (the step everyone forgets)

Oracle has **two** firewalls. The script now handles the one inside the VM
(iptables base-chain `REJECT` rules that Oracle's Ubuntu images ship with — they
silently drop traffic while UFW reports the port as allowed). You must handle
the one in the network.

Console → **Networking → Virtual Cloud Networks → <your VCN> → Security Lists →
Default Security List → Add Ingress Rules**:

| Stateless | Source | IP protocol | Destination port | Description |
| --- | --- | --- | --- | --- |
| No | `0.0.0.0/0` | TCP | `80` | HTTP + Let's Encrypt |
| No | `0.0.0.0/0` | TCP | `443` | HTTPS |

(SSH/22 is already open in the default list — leave it.)

Verify the instance is listening after the build finishes:

```bash
ssh -i ~/.ssh/oci_morgan ubuntu@<public-ip>
curl -s http://localhost:3000/api/health
tail -f /var/log/morgan-provision.log      # cloud-init path
```

Then from your laptop: `curl -sI http://<public-ip>/` → `HTTP/1.1 200 OK`.

---

## Step 5 — Give it a real domain (needed for HTTPS)

Caddy gets certificates for **names**, not IPs. Free options:

- **DuckDNS** (2 min): sign in at https://www.duckdns.org, create
  `morgandeals`, then add an `A` record pointing at your public IP. You get
  `morgandeals.duckdns.org`.
- **A real domain** if you have one: `A` record `deals` → public IP.

Once DNS resolves (`dig +short morgandeals.duckdns.org` returns your IP), switch
the site to HTTPS:

```bash
ssh -i ~/.ssh/oci_morgan ubuntu@<public-ip>
sudo bash /srv/morgan-setup/scripts/provision-vps.sh morgandeals.duckdns.org
```

Caddy provisions a Let's Encrypt certificate on first request. Check it:

```bash
curl -sI https://morgandeals.duckdns.org/ | head -3   # HTTP/2 200
systemctl status caddy --no-pager | head -5
```

Until DNS is ready the site runs over plain **http://<public-ip>/** — and logins
work there, because the bootstrap writes `COOKIE_SECURE=false` for an `http://`
site URL (a `Secure` cookie over plain HTTP is silently dropped, which looks
exactly like "wrong password"). Re-running with a domain flips it back to `true`
and rebuilds. Not something to leave running though: no HTTPS means no
Hubtel/Ako callbacks and no transport security.

If the certificate fails, it is almost always one of: DNS not propagated yet
(wait, then `sudo systemctl restart caddy`), port 80 blocked by the security
list, or the DuckDNS record still pointing at an old IP.

---

## Step 6 — Make it yours (secrets, passwords, webhooks)

```bash
ssh -i ~/.ssh/oci_morgan ubuntu@<public-ip>
sudo nano /srv/morgan/.env.production     # chmod 600, owned by morgan
```

Fill in the Hubtel/Ako values. The file already has `APP_SECRET` generated and
`NEXT_PUBLIC_SITE_URL` set to your domain. For **live** payments also set:

```ini
HUBTEL_BASE_URL=https://rmp.hubtel.com
HUBTEL_FORCE_SIMULATOR=false
```

Then, in order:

```bash
sudo systemctl restart morgan-deals

# 1. Kill the demo credentials before the site is public
cd /srv/morgan
sudo -u morgan npm run user:password admin@morgandeals.com 'a-long-new-password'
sudo -u morgan npm run user:password manager@morgandeals.com 'another-long-password'
sudo -u morgan npm run user:password staff@morgandeals.com 'yet-another-one'

# 2. Nightly backups (keeps 14)
echo "15 2 * * * cd /srv/morgan && npm run db:backup /var/backups/morgan" \
  | sudo crontab -u morgan -
```

Register these with each partner (they must be publicly reachable — this is the
part no sandbox preview can do):

| Partner | URL |
| --- | --- |
| Hubtel collections callback | `https://<domain>/api/payments/hubtel/callback` |
| Ako delivery webhook | `https://<domain>/api/webhooks/delivery/ako` |

---

## Step 7 — Verification checklist

Run these in order; each one should pass before you send the link to anyone.

| # | Command | Expect |
| --- | --- | --- |
| 1 | `curl -s https://<domain>/api/health` | `{"ok":true,…,"database":{…,"products":36,…}}` |
| 2 | `curl -sI https://<domain>/` | `HTTP/2 200`, `strict-transport-security` absent-or-present per config |
| 3 | Open `/admin`, log in with the **new** password | dashboard KPIs render |
| 4 | `systemctl is-active morgan-deals caddy` | `active` / `active` |
| 5 | `sudo -u morgan npm run db:backup /tmp/t` | writes `morgan-deals-<ts>.db` |
| 6 | Place a test order end-to-end | order appears in `/admin/orders` |
| 7 | Reboot the VM (`sudo reboot`) | site returns within ~60 s, DB intact |

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Instance created, `curl http://<ip>/` times out | VCN security list has no 80/443 ingress | Step 4 |
| Port open in console, still times out | In-VM iptables `REJECT` (Oracle Ubuntu images) | `sudo bash /srv/morgan-setup/scripts/provision-vps.sh` again — it inserts the ACCEPTs now |
| `Out of host capacity` on A1.Flex | Region/AD is full | Retry later, try the other AD, or use `VM.Standard.E2.1.Micro` |
| Build killed / `Killed` in log | 1 GB RAM, no swap | Script adds 2 GB swap automatically; check `swapon --show` |
| Caddy: `no such host` / cert retries | DNS not pointing at the instance yet | `dig +short <domain>`, then `sudo systemctl restart caddy` |
| `502` from Caddy | App not up | `journalctl -u morgan-deals -n 50` |
| `EADDRINUSE` on restart | Old process still bound | `sudo systemctl restart morgan-deals` (unit kills the cgroup) |
| Console shows instance `STOPPED` after weeks | Always Free idle reclamation | Start it; consider a weekly `curl` from cron or move to a paid micro if this matters |
| Login "succeeds" but you stay logged out on `http://<ip>` | `Secure` cookie dropped over plain HTTP | `COOKIE_SECURE=false` in `.env.production`, `systemctl restart morgan-deals` |
| Login fails only over HTTPS | Cookie built for `http://` | Set `NEXT_PUBLIC_SITE_URL=https://<domain>`, `COOKIE_SECURE=true`, re-run the provisioner (it rebuilds) |

---

## Cost guardrails

Staying at GH₵0 is easy if you avoid these:

- **Do not upgrade to Pay As You Go** unless you want to; Always Free works on
  the free plan (some regions require PAYG for A1 capacity — that is the one
  legitimate reason to upgrade, and you can still keep usage inside the free
  allowance).
- Keep **total block storage ≤ 200 GB** (boot volume + any extras).
- One A1 instance at 2 OCPU / 12 GB, or two micro instances — not both at full
  size.
- Set a **budget alert** at $1: *Billing → Budgets → Create Budget* → alert at
  1% so any accidental charge emails you immediately.
- Everything Always Free sits in the **home region only** — resources elsewhere
  are billed from the first second.

---

## Redeploying later

The script is idempotent — it pulls, rebuilds and restarts:

```bash
ssh -i ~/.ssh/oci_morgan ubuntu@<public-ip>
sudo bash /srv/morgan-setup/scripts/provision-vps.sh <domain>
```

Nothing in `/srv/morgan/data` or `.env.production` is touched, so orders and
secrets survive. Take a backup first if you are deploying a schema change:

```bash
sudo -u morgan npm run db:backup /var/backups/morgan
```
