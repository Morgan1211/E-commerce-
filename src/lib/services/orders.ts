import { execute, query, queryOne, transaction } from "@/lib/db";
import { getHubtelConfig, getStoreConfig } from "@/lib/settings";
import { randomId, orderReference } from "@/lib/utils";
import type { Order, OrderEvent, OrderItem, OrderStatus, Payment, ShippingAddress, Delivery } from "@/lib/types";
import { priceCart, type DeliveryMethod } from "./pricing";
import { createPaymentProvider } from "@/lib/payments";
import { disburseViaHubtel } from "@/lib/payments/hubtel";
import { paymentChannelMeta } from "@/lib/utils";
import { dispatchToAko } from "@/lib/delivery/ako";

export interface CreateOrderInput {
  items: Array<{ productId: number; quantity: number }>;
  customer: { name: string; email: string; phone: string };
  address: ShippingAddress;
  deliveryMethod: DeliveryMethod;
  paymentChannel: string;
  couponCode?: string | null;
  note?: string | null;
  userId?: number | null;
}

export interface CreateOrderResult {
  ok: boolean;
  order?: Order;
  checkoutUrl?: string | null;
  message?: string;
  errors?: string[];
}

function logEvent(orderId: number, status: string, note: string, actor = "system") {
  execute("INSERT INTO order_events (order_id, status, note, actor) VALUES (?, ?, ?, ?)", [
    orderId,
    status,
    note,
    actor,
  ]);
}

function notify(userId: number | null, title: string, body: string, link: string | null, type = "ORDER") {
  if (!userId) return;
  execute("INSERT INTO notifications (user_id, title, body, type, link) VALUES (?, ?, ?, ?, ?)", [
    userId,
    title,
    body,
    type,
    link,
  ]);
}

export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  const pricing = priceCart(input.items, {
    couponCode: input.couponCode ?? null,
    deliveryMethod: input.deliveryMethod,
  });

  if (pricing.lines.length === 0) {
    return { ok: false, errors: pricing.errors.length ? pricing.errors : ["Your cart is empty."] };
  }
  if (pricing.errors.length > 0 && !pricing.coupon) {
    return { ok: false, errors: pricing.errors };
  }

  const reference = orderReference();
  const totals = pricing.totals;
  const isCod = input.paymentChannel === "cash-on-delivery";

  let orderId = 0;
  try {
    transaction((db) => {
      const result = db
        .prepare(
          `INSERT INTO orders (reference, user_id, customer_name, customer_email, customer_phone, status, payment_status,
            subtotal, discount_total, shipping_total, total, currency, coupon_code, delivery_method, payment_channel,
            customer_note, shipping_address)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'GHS', ?, ?, ?, ?, ?)`,
        )
        .run(
          reference,
          input.userId ?? null,
          input.customer.name,
          input.customer.email,
          input.customer.phone,
          isCod ? "PROCESSING" : "PENDING_PAYMENT",
          isCod ? "UNPAID" : "PENDING",
          totals.subtotal,
          totals.discount,
          totals.shipping,
          totals.total,
          pricing.coupon?.code ?? null,
          input.deliveryMethod,
          input.paymentChannel,
          input.note ?? null,
          JSON.stringify(input.address),
        );
      orderId = Number(result.lastInsertRowid);

      const insertItem = db.prepare(
        `INSERT INTO order_items (order_id, product_id, name, slug, sku, image_url, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      const decrementStock = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?");

      for (const line of pricing.lines) {
        insertItem.run(
          orderId,
          line.product.id,
          line.product.name,
          line.product.slug,
          line.product.sku,
          line.image,
          line.unitPrice,
          line.quantity,
          line.lineTotal,
        );
        const decremented = decrementStock.run(line.quantity, line.product.id, line.quantity);
        if (Number(decremented.changes) === 0) {
          throw new Error(`Insufficient stock for ${line.product.name}`);
        }
      }

      if (pricing.coupon) {
        db.prepare("UPDATE coupons SET used_count = used_count + 1 WHERE id = ?").run(pricing.coupon.id);
      }
    });
  } catch (error) {
    return { ok: false, errors: [error instanceof Error ? error.message : "Could not create order"] };
  }

  logEvent(
    orderId,
    isCod ? "PROCESSING" : "PENDING_PAYMENT",
    isCod ? "Order placed — cash on delivery" : "Order placed — awaiting payment",
    input.userId ? "customer" : "guest",
  );

  notify(
    input.userId ?? null,
    `Order ${reference} received`,
    isCod ? "We are preparing your order for delivery." : "Complete your payment to confirm the order.",
    `/orders/${reference}`,
  );

  // ── Payment initiation ────────────────────────────────────────────────────
  if (isCod) {
    execute(
      `INSERT INTO payments (order_id, provider, channel, amount, currency, status, client_reference, message)
       VALUES (?, 'cash', 'cash', ?, 'GHS', 'PENDING', ?, 'Cash on delivery — collect on arrival')`,
      [orderId, totals.total, `MD-COD-${reference}`],
    );
  } else {
    const clientReference = `MD-${randomId("PAY")}`;
    const provider = createPaymentProvider();
    const paymentInsert = execute(
      `INSERT INTO payments (order_id, provider, channel, amount, currency, status, client_reference)
       VALUES (?, 'hubtel', ?, ?, 'GHS', 'PENDING', ?)`,
      [orderId, paymentChannelMeta(input.paymentChannel).badge.toLowerCase(), totals.total, clientReference],
    );
    const paymentId = paymentInsert.lastInsertRowid;

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    try {
      const result = await provider.initiate({
        amount: totals.total,
        currency: "GHS",
        clientReference,
        description: `Morgan Deals order ${reference}`,
        channel: input.paymentChannel,
        customer: input.customer,
        callbackUrl: `${siteUrl}/api/payments/hubtel/callback`,
        returnUrl: `${siteUrl}/orders/${reference}`,
      });
      const raw = {
        mode: result.simulated ? "sandbox-simulation" : result.mode,
        simulated: Boolean(result.simulated),
        environment: getHubtelConfig().environment,
        ...(result.raw as Record<string, unknown> | undefined),
      };
      execute(
        `UPDATE payments SET provider_reference = ?, checkout_url = ?, status = ?, message = ?, raw_response = ?
         WHERE id = ?`,
        [
          result.providerReference,
          result.checkoutUrl,
          result.ok ? "PENDING" : "FAILED",
          result.message,
          JSON.stringify(raw),
          paymentId,
        ],
      );
      if (!result.ok) {
        execute("UPDATE orders SET payment_status = 'FAILED', updated_at = datetime('now') WHERE id = ?", [orderId]);
        logEvent(orderId, "PAYMENT_FAILED", result.message, "hubtel");
      }
    } catch (error) {
      execute("UPDATE payments SET status = 'FAILED', message = ? WHERE id = ?", [
        error instanceof Error ? error.message : "Payment initiation error",
        paymentId,
      ]);
      logEvent(orderId, "PAYMENT_FAILED", "Could not reach the payment provider. You can retry from the order page.", "hubtel");
    }
  }

  const order = getOrderByReference(reference);
  return {
    ok: true,
    order: order ?? undefined,
    checkoutUrl: isCod ? `/orders/${reference}` : `/pay/${reference}`,
    message: isCod ? "Order placed successfully" : "Order created — complete payment to confirm",
  };
}

export function getOrderByReference(reference: string): Order | null {
  const order = queryOne<Order & { shipping_address: string }>("SELECT * FROM orders WHERE reference = ?", [reference]);
  if (!order) return null;
  const items = query<OrderItem>("SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC", [order.id]);
  return {
    ...order,
    shipping_address: safeParse<ShippingAddress>(order.shipping_address as unknown as string),
    items,
  };
}

export function getOrderById(id: number): Order | null {
  const order = queryOne<Order & { shipping_address: string }>("SELECT * FROM orders WHERE id = ?", [id]);
  if (!order) return null;
  const items = query<OrderItem>("SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC", [order.id]);
  return {
    ...order,
    shipping_address: safeParse<ShippingAddress>(order.shipping_address as unknown as string),
    items,
  };
}

function safeParse<T>(value: string | null | undefined): T {
  try {
    return JSON.parse(value ?? "{}") as T;
  } catch {
    return {} as T;
  }
}

export function getOrderEvents(orderId: number): OrderEvent[] {
  return query<OrderEvent>(
    "SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at ASC, id ASC",
    [orderId],
  );
}

export function getOrderPayment(orderId: number): Payment | null {
  return queryOne<Payment>("SELECT * FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1", [orderId]);
}

export function getOrderDelivery(orderId: number): Delivery | null {
  return queryOne<Delivery>("SELECT * FROM deliveries WHERE order_id = ? ORDER BY id DESC LIMIT 1", [orderId]);
}

export function setOrderStatus(orderId: number, status: OrderStatus, note: string, actor = "admin") {
  execute("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?", [status, orderId]);
  logEvent(orderId, status, note, actor);
  const order = queryOne<{ user_id: number | null; reference: string }>(
    "SELECT user_id, reference FROM orders WHERE id = ?",
    [orderId],
  );
  if (order) {
    notify(order.user_id, `Order ${order.reference} updated`, note, `/orders/${order.reference}`);
  }
}

/**
 * Marks a payment as successful and advances the order. Idempotent.
 */
export function markOrderPaid(reference: string, paymentReference: string | null, message = "Payment confirmed", actor = "hubtel") {
  const order = queryOne<Order>("SELECT * FROM orders WHERE reference = ?", [reference]);
  if (!order) return { ok: false, message: "Order not found" };
  if (order.payment_status === "PAID") return { ok: true, message: "Already paid" };

  execute(
    "UPDATE orders SET payment_status = 'PAID', status = 'PROCESSING', updated_at = datetime('now') WHERE id = ?",
    [order.id],
  );
  execute(
    `UPDATE payments SET status = 'SUCCESS', paid_at = datetime('now'), provider_reference = COALESCE(?, provider_reference), message = ?
     WHERE order_id = ? AND status != 'SUCCESS'`,
    [paymentReference, message, order.id],
  );
  execute("UPDATE products SET sold_count = sold_count + 1 WHERE id IN (SELECT product_id FROM order_items WHERE order_id = ?)", [
    order.id,
  ]);
  logEvent(order.id, "PAID", message, actor);
  notify(order.user_id, `Payment received for ${reference}`, "Your order is confirmed and being prepared for dispatch.", `/orders/${reference}`);
  return { ok: true, message: "Order marked as paid" };
}

export function markOrderFailed(reference: string, reason: string) {
  const order = queryOne<Order>("SELECT * FROM orders WHERE reference = ?", [reference]);
  if (!order || order.payment_status === "PAID") return { ok: false };
  execute("UPDATE orders SET payment_status = 'FAILED', updated_at = datetime('now') WHERE id = ?", [order.id]);
  execute("UPDATE payments SET status = 'FAILED', message = ? WHERE order_id = ? AND status = 'PENDING'", [reason, order.id]);
  logEvent(order.id, "PAYMENT_FAILED", reason, "hubtel");
  return { ok: true };
}

export function cancelOrder(orderId: number, reason: string, actor = "admin") {
  const order = queryOne<Order>("SELECT * FROM orders WHERE id = ?", [orderId]);
  if (!order) return { ok: false, message: "Order not found" };
  if (["DELIVERED", "CANCELLED", "REFUNDED"].includes(order.status)) {
    return { ok: false, message: "This order can no longer be cancelled" };
  }
  const items = query<{ product_id: number | null; quantity: number }>(
    "SELECT product_id, quantity FROM order_items WHERE order_id = ?",
    [orderId],
  );
  transaction((db) => {
    for (const item of items) {
      if (item.product_id) {
        db.prepare("UPDATE products SET stock = stock + ? WHERE id = ?").run(item.quantity, item.product_id);
      }
    }
    db.prepare("UPDATE orders SET status = 'CANCELLED', updated_at = datetime('now') WHERE id = ?").run(orderId);
  });
  logEvent(orderId, "CANCELLED", reason, actor);
  notify(order.user_id, `Order ${order.reference} cancelled`, reason, `/orders/${order.reference}`);
  return { ok: true, message: "Order cancelled" };
}

export async function refundOrder(orderId: number, reason: string, actor = "admin") {
  const order = queryOne<Order>("SELECT * FROM orders WHERE id = ?", [orderId]);
  if (!order) return { ok: false, message: "Order not found" };

  // Money leaves the merchant account on Hubtel — try that first so the ledger and
  // the gateway never disagree. Simulation, cash orders and unprovisioned accounts
  // skip the call.
  let providerNote = "";
  const isCash = order.payment_channel === "cash-on-delivery";
  if (!isCash) {
    const result = await disburseViaHubtel({
      amount: order.total,
      phone: order.customer_phone,
      reference: `MD-RFND-${order.reference}`,
      description: `Refund for ${order.reference}`,
    });
    providerNote = result.simulated
      ? " · sandbox simulator"
      : result.ok
        ? ` · Hubtel ref ${result.providerReference ?? "sent"}`
        : ` · Hubtel: ${result.message}`;
    if (!result.ok) {
      logEvent(orderId, "REFUND_FAILED", result.message, actor);
      return { ok: false, message: `Hubtel rejected the refund: ${result.message}` };
    }
  }

  const detail = `${reason}${providerNote}`;
  execute("UPDATE orders SET status = 'REFUNDED', payment_status = 'REFUNDED', updated_at = datetime('now') WHERE id = ?", [
    orderId,
  ]);
  execute("UPDATE payments SET status = 'REFUNDED', message = ? WHERE order_id = ?", [detail, orderId]);
  logEvent(orderId, "REFUNDED", detail, actor);
  notify(order.user_id, `Refund issued for ${order.reference}`, reason, `/orders/${order.reference}`);
  return { ok: true, message: `Refund issued${providerNote}` };
}

/**
 * Dispatches an order to Ako Delivery and records the rider assignment.
 */
export async function dispatchOrder(orderId: number, actor = "admin") {
  const order = getOrderById(orderId);
  if (!order) return { ok: false, message: "Order not found" };
  if (order.payment_status !== "PAID" && order.payment_channel !== "cash-on-delivery") {
    return { ok: false, message: "Only paid (or cash-on-delivery) orders can be dispatched" };
  }

  const config = getStoreConfig();
  const address = order.shipping_address;
  const dropoff = [address.line1, address.area, address.city, address.region].filter(Boolean).join(", ");
  const quote = await getQuoteSafely(order);

  const result = await dispatchToAko({
    orderReference: order.reference,
    pickupAddress: config.address,
    dropoffAddress: dropoff,
    customer: { name: order.customer_name, phone: order.customer_phone },
    quoteId: quote.quoteId,
    fee: order.shipping_total || quote.fee,
    notes: order.customer_note ?? undefined,
    packageValue: order.total,
  });

  if (!result.ok) {
    logEvent(orderId, "DISPATCH_FAILED", result.message, actor);
    return { ok: false, message: result.message };
  }

  const deliveryInsert = execute(
    `INSERT INTO deliveries (order_id, provider, provider_reference, status, rider_name, rider_phone, vehicle,
      pickup_address, dropoff_address, distance_km, fee, eta_minutes, tracking_url, quote_id, raw_response)
     VALUES (?, 'ako', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      orderId,
      result.providerReference,
      result.status,
      result.riderName,
      result.riderPhone,
      result.vehicle,
      config.address,
      dropoff,
      quote.distanceKm,
      order.shipping_total || quote.fee,
      result.etaMinutes,
      result.trackingUrl,
      quote.quoteId,
      JSON.stringify(result.raw ?? {}),
    ],
  );

  execute("UPDATE orders SET status = 'AWAITING_PICKUP', updated_at = datetime('now') WHERE id = ?", [orderId]);
  logEvent(
    orderId,
    "AWAITING_PICKUP",
    `Dispatched to Ako${result.mode === "sandbox-simulation" ? " (simulated)" : ""} — rider ${
      result.riderName ?? "assigning"
    }${result.vehicle ? ` (${result.vehicle})` : ""}`,
    actor,
  );
  execute("INSERT INTO delivery_events (delivery_id, status, note) VALUES (?, 'ASSIGNED', ?)", [
    deliveryInsert.lastInsertRowid,
    `Rider ${result.riderName ?? "pending"} assigned via Ako`,
  ]);
  notify(order.user_id, `Rider assigned to ${order.reference}`, `${result.riderName ?? "A rider"} will pick up your order shortly.`, `/orders/${order.reference}`);

  return { ok: true, message: result.message, delivery: result };
}

async function getQuoteSafely(order: Order) {
  const { getDeliveryQuote } = await import("@/lib/delivery/ako");
  const config = getStoreConfig();
  try {
    return await getDeliveryQuote({
      pickup: { address: config.address },
      dropoff: {
        address: order.shipping_address.line1,
        city: order.shipping_address.city,
        region: order.shipping_address.region,
      },
      service: order.delivery_method === "express" ? "express" : "standard",
    });
  } catch {
    return { quoteId: null, fee: order.shipping_total, distanceKm: 0, etaMinutes: 0 };
  }
}

export function listOrdersForUser(userId: number) {
  return query<Order>(
    "SELECT * FROM orders WHERE user_id = ? ORDER BY placed_at DESC LIMIT 40",
    [userId],
  );
}

export interface OrderFilters {
  status?: string;
  search?: string;
  page?: number;
  perPage?: number;
  paymentStatus?: string;
}

export function listOrders(filters: OrderFilters = {}) {
  const { status, search, page = 1, perPage = 20, paymentStatus } = filters;
  const where: string[] = [];
  const params: Array<string | number> = [];
  if (status && status !== "ALL") {
    where.push("status = ?");
    params.push(status);
  }
  if (paymentStatus && paymentStatus !== "ALL") {
    where.push("payment_status = ?");
    params.push(paymentStatus);
  }
  if (search) {
    where.push("(reference LIKE ? OR customer_name LIKE ? OR customer_email LIKE ? OR customer_phone LIKE ?)");
    const term = `%${search}%`;
    params.push(term, term, term, term);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = queryOne<{ count: number }>(`SELECT COUNT(*) as count FROM orders ${whereSql}`, params)?.count ?? 0;
  const rows = query<Order>(
    `SELECT * FROM orders ${whereSql} ORDER BY placed_at DESC LIMIT ? OFFSET ?`,
    [...params, Math.min(perPage, 100), (Math.max(page, 1) - 1) * perPage],
  );
  return { orders: rows, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}
