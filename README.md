# Morgan Deals

A complete, production-shaped e-commerce platform for the Ghanaian market — Jumia-style
storefront, full checkout with **Hubtel** payments (sandbox ready), **Ako** rider
dispatch, customer accounts, and a role-based **super admin console**.

Built with Next.js 15 (App Router), React 19, TypeScript (strict) and Tailwind CSS.
Data lives in SQLite through Node's built-in `node:sqlite` — no native build step, no
external database to provision.

---

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000  (binds 0.0.0.0)
```

The database (`data/morgan-deals.db`) is created and seeded automatically on first
request — 12 categories, 36 products with real photography, 28 historical orders,
121 reviews, coupons and demo accounts.

```bash
npm run typecheck    # tsc --noEmit — clean
npm run build        # production build
npm run db:seed      # force demo data (idempotent)
npm run db:reset     # delete the database; it re-seeds on next boot
npm run db:keys      # copy HUBTEL_*/AKO_* env vars into the settings table
```

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Super admin | `admin@morgandeals.com` | `Admin@1234` |
| Admin | `manager@morgandeals.com` | `Admin@1234` |
| Staff | `staff@morgandeals.com` | `Staff@1234` |
| Customer | `customer@morgandeals.com` | `Customer@1234` |

Coupons: `MORGAN10` (10% off), `GHANA50` (GH₵50 off over GH₵400), `FREESHIP` (free
delivery), `FLASH15` (15% off flash items).

---

## What's inside

### Storefront

- **Home** — hero, category rail, flash deals with countdown, curated carousels,
  trust strip, newsletter.
- **Catalogue** — `/products` with search, category + price + brand filters, sorting,
  pagination; `/category/[slug]`; `/search`; `/deals`.
- **Product page** — gallery with thumbnails, variant/quantity selection, stock urgency,
  delivery estimate, reviews with rating breakdown, related products.
- **Cart & checkout** — slide-over cart, coupon validation, address capture, delivery
  method (standard / express / pickup), payment channel selection, live totals.
- **Payment** — Hubtel hosted checkout in live mode, in-page simulator in sandbox mode.
- **Order tracking** — `/track` by reference, full timeline, invoice PDF-style page,
  Ako rider card with ETA.
- **Account** — dashboard, orders, addresses, profile, notifications.
- **Wishlist** — synced to the account when signed in, local otherwise.
- **Content & legal** — help centre with searchable FAQ, about, contact (stored in DB),
  terms, privacy, returns, custom 404 and error boundaries.

### Admin console (`/admin`)

| Section | What it does | Minimum role |
| --- | --- | --- |
| Dashboard | KPIs, revenue chart, pipeline, funnel, recent orders, low stock, integration health | Staff |
| Orders | Filter/search, detail view, status transitions, dispatch, cancel, refund | Staff |
| Deliveries | Ako dispatch log, rider details, awaiting-dispatch queue | Staff |
| Reviews | Approve / reject / delete with verification badges | Staff |
| Products | Full CRUD, stock adjustments, drafts, image management | Admin |
| Categories | CRUD with ordering and cover images | Admin |
| Coupons | Create, pause/resume, usage caps | Admin |
| Payments | Transaction log with provider references | Admin |
| Analytics | Revenue trend vs previous period, channel mix, top products, category split | Admin |
| Customers | Directory with lifetime spend and last order | Admin |
| Integrations | Hubtel + Ako credentials, mode switch, connection tests, webhook URLs | Admin |
| Team & roles | Invite staff, change roles, suspend accounts | Super admin |
| Store settings | Brand, contact, fees, thresholds, announcement bar | Super admin |
| Audit log | Every privileged action with actor and metadata | Super admin |

Access control is enforced **server-side**: `requireAdmin(minRole)` in
`src/app/admin/layout.tsx` guards the whole section, every server action re-checks the
role, and the sidebar hides what a role cannot use.

### Integrations

Both partners are pluggable and run in a **simulation** mode when unconfigured, so the
entire journey is demoable before keys arrive.

- **Hubtel** — receive-money checkout, polling status, idempotent callback, refunds.
- **Ako** — delivery quotes at checkout, rider dispatch, tracking URL, HMAC-signed
  webhook that advances order state.

See [`docs/INTEGRATIONS.md`](docs/INTEGRATIONS.md) for payload contracts, the state
machine mapping and a testing checklist. Keys can be entered at `/admin/integrations`
or supplied via `.env.local` (copy `.env.example`).

---

## Architecture

```
src/
├── app/
│   ├── (storefront)          page, products, category, search, product, cart,
│   │                         checkout, pay, orders, track, wishlist, deals,
│   │                         account/*, auth/*, help, about, contact, legal/*
│   ├── admin/                role-guarded console + server actions
│   └── api/                  auth, cart, checkout, coupons, orders, payments,
│                             delivery, webhooks, contact, reviews, newsletter, health
├── components/
│   ├── layout/               header, search, footer, logo, newsletter
│   ├── shop/                 product card, gallery, purchase panel, cart, checkout,
│   │                         payment panel, filters, reviews, wishlist, countdown
│   ├── admin/                sidebar, topbar, ui kit, charts, forms, product/order
│   ├── account/ auth/ order/ ui/ info/
│   └── providers/            cart + wishlist context with localStorage persistence
├── lib/
│   ├── db/                   schema, connection, catalogue seed data
│   ├── services/             pricing, catalog, orders, analytics
│   ├── payments/             provider interface, Hubtel implementation, factory
│   ├── delivery/             Ako quote + dispatch
│   ├── auth/                 bcrypt hashing, JWT sessions, RBAC matrix
│   ├── settings.ts           settings store + typed provider config
│   ├── validation.ts         zod schemas shared by API and forms
│   └── utils.ts              money, dates, slugs, status maps, payment metadata
└── scripts/                  seed entry point, image pipeline, db reset
```

Design decisions worth knowing:

- **Money** is stored in pesewas-free `REAL` cedis and always formatted through
  `formatMoney()` so `GH₵` formatting never drifts.
- **Sessions** are stateless JWTs in `httpOnly`, `sameSite=lax` cookies; roles are
  re-read from the token, and privileged actions re-verify against the database.
- **Checkout is transactional** — order, items, payment row and event log are written
  in one `transaction()` block, so a partial order can never exist.
- **Images** are served from `/public/images` with a documented naming convention
  (`products/<slug>-<n>.jpg`, `categories/<slug>.jpg`), generated by
  `scripts/process-images.mjs`.

---

## Environment

Everything works with no configuration. Optional variables (see `.env.example`):

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
APP_SECRET=                      # JWT signing secret — set in production

# Hubtel (collections + payouts)
HUBTEL_CLIENT_ID=                # API ID from the developer portal
HUBTEL_CLIENT_SECRET=            # sk_test_… for sandbox
HUBTEL_MERCHANT_ACCOUNT=         # collection account
HUBTEL_DISBURSEMENT_ACCOUNT=     # refunds / payouts
HUBTEL_BASE_URL=https://rmp.sandbox.hubtel.com
HUBTEL_CHECKOUT_BASE_URL=https://payproxyapi.hubtel.com
HUBTEL_STATUS_BASE_URL=https://api-txnstatus.hubtel.com
HUBTEL_FORCE_SIMULATOR=false

# Ako (rider dispatch)
AKO_API_KEY=                     # ak_test_… keys run as sandbox
AKO_API_SECRET=
AKO_WEBHOOK_SECRET=
```

Environment variables override anything saved in Admin → Integrations, and the admin screen
tells you when that is the case. Both providers fail **open**: if the API host is unreachable
(paywalled network, offline demo, CI), the app falls back to its simulator, records why on the
payment/delivery row, and a 60-second circuit breaker keeps checkout fast.

Never commit `.env.local`. Rotate `APP_SECRET` before going live — changing it
invalidates all existing sessions.

---

## Deployment

Morgan Deals is a long-running Node 22 server with a SQLite file on disk, so it needs a host
with a **persistent volume** and a public HTTPS URL (VPS, Railway, Render, Fly.io, Docker —
not serverless).

Full step-by-step instructions, including systemd units, a Dockerfile, webhook registration
and a go-live checklist: **[docs/DEPLOY.md](docs/DEPLOY.md)**.

No card at all? **[docs/DEPLOY-NOCARD.md](docs/DEPLOY-NOCARD.md)** — Tailscale Funnel from a
machine you already own (stable HTTPS URL, real disk), Cloudflare quick tunnel for a
throwaway link, or SnapDeploy to host the Dockerfile card-free.

Zero-sysadmin option: **Fly.io Free plan** — `fly.toml` and a step-by-step guide are in
**[docs/DEPLOY-FLY.md](docs/DEPLOY-FLY.md)** (one 512 MB machine + 1 GB volume = $3.84/month,
inside the free allowance).

Free-forever option (Oracle Cloud Always Free or GCP e2-micro — both give a real disk):
the guide includes a one-command bootstrap that installs Node, Caddy, HTTPS, systemd and
swap on a fresh Ubuntu box. Oracle users get a start-to-finish signup walkthrough in
**[docs/DEPLOY-ORACLE.md](docs/DEPLOY-ORACLE.md)**, plus
[`deploy/oracle-cloud-init.yaml`](deploy/oracle-cloud-init.yaml) to paste into the
instance's cloud-init field so the app installs itself on first boot.

```bash
# on the server, as root
sudo bash scripts/provision-vps.sh morgandeals.com
```

```bash
cp .env.example .env.production     # fill in APP_SECRET + NEXT_PUBLIC_SITE_URL
npm ci && npm run build && npm run start
curl -s http://localhost:3000/api/health
```

Operational helpers:

```bash
npm run db:backup /var/backups/morgan          # consistent snapshot, keeps 14
npm run user:password admin@morgandeals.com '…' # rotate the seeded demo password
npm run db:keys                                 # push HUBTEL_*/AKO_* env vars into the DB
```

### Going live checklist

1. Set `APP_SECRET`, `NEXT_PUBLIC_SITE_URL` and `NODE_ENV=production`.
2. Enter Hubtel live credentials at `/admin/integrations`; register the callback URL
   `https://<domain>/api/payments/hubtel/callback`.
3. Enter Ako credentials; register `https://<domain>/api/webhooks/delivery/ako` and
   store the signing secret.
4. Use **Test connection** for both providers on `/admin/integrations`.
5. Place a small live order end-to-end, then refund it to verify the money path.
6. Move the SQLite file to a persistent volume (or swap `src/lib/db` for your managed
   Postgres — all queries live in `src/lib/services`).

---

## License

See [LICENSE](LICENSE).
