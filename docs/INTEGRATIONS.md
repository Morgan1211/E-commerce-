# Integrations — Hubtel payments & Ako delivery

Morgan Deals is built so both partners can be switched between **sandbox simulation**
and **live** without touching application code. Credentials live in the `settings`
table (editable at `/admin/integrations`) or in environment variables, which always win.

```
getHubtelConfig().mode  // "live" | "sandbox-simulation"
getAkoConfig().mode     // "live" | "sandbox-simulation"
```

When a provider has no credentials, a deterministic simulator keeps the whole
`browse → cart → checkout → pay → dispatch → deliver` journey demoable. No real
charges are created and no rider is booked.

---

## 1. Hubtel — collections

### Credentials

| Setting | Env var | Where to find it |
| --- | --- | --- |
| API ID / Client ID | `HUBTEL_CLIENT_ID` | Hubtel developer dashboard → your app |
| Secret key | `HUBTEL_CLIENT_SECRET` | same app (`sk_test_…` for sandbox) |
| Collection account | `HUBTEL_MERCHANT_ACCOUNT` | Hubtel dashboard (e.g. `2017294`) |
| Disbursement account | `HUBTEL_DISBURSEMENT_ACCOUNT` | used for refunds/payouts (e.g. `2017295`) |
| Receive-money host | `HUBTEL_BASE_URL` | `https://rmp.sandbox.hubtel.com` (sandbox) / `https://rmp.hubtel.com` (live) |
| Hosted checkout host | `HUBTEL_CHECKOUT_BASE_URL` | `https://payproxyapi.hubtel.com` |
| Transaction status host | `HUBTEL_STATUS_BASE_URL` | `https://api-txnstatus.hubtel.com` |
| Callback URL | `HUBTEL_CALLBACK_URL` | `{SITE_URL}/api/payments/hubtel/callback` |

> **Careful:** `https://developers.hubtel.com/sandbox` is the documentation portal, not an API
> host. Requests sent there will never succeed — use the three API hosts above.

Credentials can be supplied two ways, and **environment variables win**:

1. `.env.local` (recommended for deployments — never committed).
2. Admin → Integrations (stored in the `settings` table, secrets write-only and never sent
   back to the browser; the screen shows a banner when env vars are overriding it).

`HUBTEL_FORCE_SIMULATOR=true` keeps the in-app simulator running even with valid keys, which is
handy when the API is unreachable from your network.

### Endpoints used

| Purpose | Method + path |
| --- | --- |
| Card / hosted checkout | `POST {CHECKOUT_HOST}/items/initiate` → `data.checkoutUrl` |
| Mobile money push | `POST {BASE_URL}/v2/merchantaccount/merchants/{collection}/receive/mobilemoney` |
| Transaction status | `GET {STATUS_HOST}/transactions/{collection}/status?clientReference=…` |
| Refund / payout | `POST {BASE_URL}/v2/merchantaccount/merchants/{disbursement}/disburse/mobilemoney` |

All calls time out after 4.5s and are made with `Authorization: Basic base64(clientId:clientSecret)`.

### Checkout flow

1. Customer picks **Mobile money** or **Card** and submits `/checkout`.
2. `POST /api/checkout` creates the order (`PENDING_PAYMENT`), order items, a
   `payments` row (`PENDING`) and returns `{ reference, total, redirect: "/pay/<ref>" }`.
3. `/pay/<ref>` renders the payment panel.
   - **Live** → `createHubtelProvider().initiate()` calls Hubtel's *Receive Money*
     (`POST /v2/merchantaccount/merchants/{merchantAccount}/receive/mobilemoney` or
     `/receive/checkout` for cards) and returns a `checkoutUrl`; the browser is sent there.
     While the customer is away, the panel polls `POST /api/payments/status` every 8s.
   - **Sandbox** → the simulator shows *Approve* / *Decline* buttons that call
     `POST /api/payments/simulate`.
4. Hubtel calls the callback URL. The handler is **idempotent**: it looks the payment
   up by `client_reference`, and only a `PAID` transition flips the order to `PAID`,
   writes an `order_events` row and notifies the customer.
5. Success returns the customer to `/orders/<reference>`, which shows the timeline,
   invoice (`/api/orders/<reference>/invoice`) and delivery status.

### When Hubtel is unreachable (fail-open, never fail-closed)

Checkout must never dead-end a paying customer, so:

- a transport failure (DNS, timeout, TLS) flips **that payment** to the in-app simulator and
  records the exact endpoint + error on the payment row;
- the checkout screen shows the reason verbatim, with the approve/decline controls;
- a **60-second circuit breaker** then short-circuits further calls, so the next checkout is
  instant instead of burning another timeout;
- HTTP-level rejections (bad keys, invalid payload) are recorded the same way, with Hubtel's
  response code in the message;
- `/api/payments/simulate` refuses to fire when a real `checkout_url` exists, so live payments
  can never be "approved" locally.

### Callback contract

Hubtel posts JSON similar to:

```json
{
  "ResponseCode": "0000",
  "Status": "Success",
  "Data": {
    "ClientReference": "MD-2026-000123",
    "TransactionId": "57b1c0b5…",
    "Amount": 1299.0,
    "PaymentType": "mobilemoney",
    "Message": "Payment successful"
  }
}
```

The route accepts the payload shape defensively (`ClientReference` / `clientReference`,
`TransactionId` / `Transactionid`, nested `Data` or flat) so sandbox and production
formats both work. Unknown fields are ignored.

### Refunds

`refundOrderAction` (admin) calls the disbursement API first, then writes the `REFUNDED`
payment row and moves the order to `REFUNDED`. A provider rejection aborts the local change so
books and gateway never disagree; a transport failure is reported to the admin and logged as
`ORDER_REFUND_FAILED` rather than silently pretending the money moved.

Cash-on-delivery orders and unprovisioned disbursement accounts skip the API and are recorded
as manual refunds.

---

## 2. Ako — rider dispatch

### Credentials

| Setting | Env var | Notes |
| --- | --- | --- |
| API key | `AKO_API_KEY` | From your Ako account manager |
| API secret | `AKO_API_SECRET` | Used to sign requests |
| Base URL | `AKO_BASE_URL` | Default `https://api.ako.africa/v1` |
| Webhook secret | `AKO_WEBHOOK_SECRET` | HMAC-SHA256 key for inbound events |

Keys beginning `ak_test_` are treated as sandbox credentials and shown as such in the admin UI.

### Quote → dispatch

1. At checkout, `/api/delivery/quote` calls `getDeliveryQuote({ pickup, dropoff })`
   with the store address and the customer's address. It returns a fee, `etaMinutes`
   and `distanceKm`; the fee is written into the order so storefront pricing and
   partner pricing never drift.
2. An admin (or the fulfilment flow) dispatches a paid order from
   `/admin/orders/<id>` → **Dispatch via Ako**. `dispatchOrder()`:
   - creates/updates a `deliveries` row with `status = 'PENDING'`,
   - calls `POST {AKO_BASE_URL}/deliveries` with pickup, dropoff, parcel value and
     customer contact,
   - stores `provider_reference`, rider name/phone, ETA and `tracking_url`,
   - moves the order to `AWAITING_PICKUP` and appends an `order_events` row.

If the Ako API cannot be reached, dispatch falls back to a simulated rider (recorded as
`"fallback": true` with the error in `deliveries.raw_response`) so fulfilment is never blocked;
a 60-second circuit breaker prevents repeated timeouts. HTTP-level rejections (e.g. 401 on a bad
key) still fail loudly so the credentials get fixed.
3. The customer sees rider details on `/orders/<reference>` and `/track`.

### Webhook

`POST /api/webhooks/delivery/ako` with header `x-ako-signature: sha256=<hmac>`:
the raw body is verified against `AKO_WEBHOOK_SECRET` in constant time. Events map
onto the local state machine:

| Ako event | Delivery status | Order status |
| --- | --- | --- |
| `delivery.accepted` | `ACCEPTED` | `AWAITING_PICKUP` |
| `rider.arrived_pickup` | `AT_PICKUP` | `AWAITING_PICKUP` |
| `delivery.picked_up` | `PICKED_UP` | `DISPATCHED` |
| `delivery.in_transit` | `IN_TRANSIT` | `IN_TRANSIT` |
| `delivery.delivered` | `DELIVERED` | `DELIVERED` |
| `delivery.failed` | `FAILED` | `DISPATCHED` (with failure event) |
| `delivery.cancelled` | `CANCELLED` | `CANCELLED` |

Duplicate events are safe: the handler only advances state forward and records an
event id so replays are ignored.

---

## 3. Swapping providers

Both providers sit behind small interfaces:

```ts
// src/lib/payments/types.ts
interface PaymentProvider {
  id: string;
  initiate(input: InitiateInput): Promise<InitiateResult>;
  verify(reference: string): Promise<VerifyResult>;
}

// src/lib/delivery/ako.ts
getDeliveryQuote({ pickup, dropoff }): Promise<Quote>
dispatchOrder(orderId, actorId): Promise<DispatchResult>
```

To add Paystack/Flutterwave, implement `PaymentProvider` and return it from
`createPaymentProvider()`; to add another courier, implement the same quote/dispatch
pair and branch on `DELIVERY_PROVIDER`. The storefront, checkout and admin screens
consume only these interfaces.

---

## 4. Testing checklist

```bash
# 1. Sandbox journey (no credentials)
npm run dev
# → add to cart → checkout → pay → approve in the simulator → /orders/<ref>

# 2. Admin dispatch
# → /admin/orders/<id> → Dispatch via Ako → rider card appears

# 3. Webhook replay protection
curl -X POST localhost:3000/api/webhooks/delivery/ako \
  -H 'content-type: application/json' \
  -H 'x-ako-signature: sha256=<computed>' \
  -d '{"event":"delivery.delivered","data":{"deliveryId":"AKO-1","orderReference":"MD-2026-000123"}}'
```

`/admin/integrations` shows each provider's mode (Live / Simulator), the key environment
(test/live), and two **Test connection** buttons that perform a real authenticated ping and
report the provider's own response — including "could not be reached" when the network blocks
egress.

To push credentials into the database instead of `.env.local`:

```bash
set -a; . ./.env.local; set +a   # load the keys into the shell
npm run db:keys                  # writes them to the settings table
```
