import type { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  REVIEW_POOL,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_CUSTOMERS,
  SEED_PRODUCTS,
  SEED_USERS,
} from "./catalog";

const SEED_VERSION = "2026.12.1";

/** Deterministic PRNG so demo data is stable between fresh databases. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261231);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const between = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

function daysAgo(days: number, hourOffset = 0) {
  const date = new Date(Date.now() - days * 86400000 - hourOffset * 3600000);
  return date.toISOString().slice(0, 19).replace("T", " ");
}

function orderRef(date: Date, index: number) {
  const y = String(date.getFullYear()).slice(2);
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `MD-${y}${m}${d}-${String(1000 + index).slice(-4)}`;
}

export function seedDatabase(db: DatabaseSync) {
  const existing = db.prepare("SELECT value FROM settings WHERE key = 'seed_version'").get() as
    | { value: string }
    | undefined;
  if (existing?.value === SEED_VERSION) return;

  const now = new Date().toISOString().slice(0, 19).replace("T", " ");

  // ── Settings ────────────────────────────────────────────────────────────
  const defaultSettings: Array<[string, string, number]> = [
    ["store_name", "Morgan Deals", 0],
    ["store_tagline", "Ghana's smartest place to shop", 0],
    ["support_email", "support@morgandeals.com", 0],
    ["support_phone", "+233 24 000 0000", 0],
    ["whatsapp", "+233 24 000 0000", 0],
    ["store_address", "Adum, Kejetia Road, Kumasi, Ashanti Region", 0],
    ["vat_rate", "0", 0],
    ["free_shipping_threshold", "500", 0],
    ["standard_delivery_fee", "25", 0],
    ["express_delivery_fee", "45", 0],
    ["payment_provider", "hubtel", 0],
    ["hubtel_client_id", "", 1],
    ["hubtel_client_secret", "", 1],
    ["hubtel_merchant_account", "", 1],
    ["hubtel_disbursement_account", "", 1],
    ["hubtel_callback_url", "", 0],
    ["hubtel_base_url", "https://rmp.sandbox.hubtel.com", 0],
    ["hubtel_checkout_base_url", "https://payproxyapi.hubtel.com", 0],
    ["hubtel_status_base_url", "https://api-txnstatus.hubtel.com", 0],
    ["hubtel_force_simulator", "false", 0],
    ["delivery_provider", "ako", 0],
    ["ako_api_key", "", 1],
    ["ako_api_secret", "", 1],
    ["ako_base_url", "https://api.ako.africa/v1", 0],
    ["ako_webhook_secret", "", 1],
    ["store_hours", "Mon – Sat, 8:00am – 8:00pm", 0],
    ["announcement", "Free delivery on orders above GH₵500 · Same-day dispatch in Kumasi & Accra", 0],
  ];
  const insertSetting = db.prepare(
    "INSERT INTO settings (key, value, is_secret) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  );
  for (const [key, value, secret] of defaultSettings) insertSetting.run(key, value, secret);

  // ── Users ───────────────────────────────────────────────────────────────
  const insertUser = db.prepare(
    `INSERT INTO users (email, password_hash, first_name, last_name, phone, role, status, avatar_url, email_verified, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', NULL, 1, ?)`,
  );

  const userIds: Record<string, number> = {};
  for (const user of SEED_USERS) {
    const hash = bcrypt.hashSync(user.password, 10);
    const result = insertUser.run(user.email, hash, user.firstName, user.lastName, user.phone, user.role, daysAgo(120));
    userIds[user.email] = Number(result.lastInsertRowid);
  }

  const customerHashes = bcrypt.hashSync("Customer@1234", 10);
  for (const customer of SEED_CUSTOMERS) {
    const result = insertUser.run(
      customer.email,
      customerHashes,
      customer.firstName,
      customer.lastName,
      customer.phone,
      "CUSTOMER",
      daysAgo(between(5, 110)),
    );
    userIds[customer.email] = Number(result.lastInsertRowid);
    db.prepare(
      `INSERT INTO addresses (user_id, label, recipient_name, phone, line1, area, city, region, landmark, is_default)
       VALUES (?, 'Home', ?, ?, ?, ?, ?, ?, ?, 1)`,
    ).run(
      Number(result.lastInsertRowid),
      `${customer.firstName} ${customer.lastName}`,
      customer.phone,
      pick(["House 12, Block C", "Apartment 4B, Ridge Court", "No. 27 Adum Road", "Plot 9, Ahodwo Estate"]),
      pick(["Ahodwo", "Asokwa", "East Legon", "Airport Residential", "Anaji", "Tema Community 25"]),
      customer.city,
      customer.region,
      pick(["Opposite the Shell station", "Behind the Total filling station", "Next to the community clinic"]),
    );
  }

  // Default address for the demo shopper.
  db.prepare(
    `INSERT INTO addresses (user_id, label, recipient_name, phone, line1, area, city, region, landmark, is_default)
     VALUES (?, 'Home', 'Kwabena Asare', '+233 24 555 0192', 'House 14, Ahodwo Roundabout', 'Ahodwo', 'Kumasi', 'Ashanti', 'Opposite the Ahodwo pharmacy', 1)`,
  ).run(userIds["customer@morgandeals.com"]);

  // ── Categories ──────────────────────────────────────────────────────────
  const insertCategory = db.prepare(
    `INSERT INTO categories (name, slug, description, icon, image_url, sort_order, is_featured, is_active)
     VALUES (?, ?, ?, ?, ?, ?, 1, 1)`,
  );
  const categoryIds: Record<string, number> = {};
  for (const category of SEED_CATEGORIES) {
    const result = insertCategory.run(
      category.name,
      category.slug,
      category.description,
      category.icon,
      category.image,
      category.sort,
    );
    categoryIds[category.slug] = Number(result.lastInsertRowid);
  }

  // ── Products ────────────────────────────────────────────────────────────
  const insertProduct = db.prepare(
    `INSERT INTO products
      (sku, name, slug, brand, category_id, short_description, description, highlights, specs, images,
       price, compare_price, cost_price, stock, low_stock_threshold, rating_avg, rating_count, sold_count,
       status, is_featured, is_flash_sale, flash_ends_at, free_shipping, warranty, seller, tags, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5, ?, ?, ?, 'ACTIVE', ?, ?, ?, ?, ?, 'Morgan Deals', ?, ?, ?)`,
  );
  const productIds: Record<string, number> = {};
  const imagesBySlug: Record<string, string> = {};
  const flashEnd = new Date(Date.now() + 36 * 3600 * 1000).toISOString();
  const flashEnd2 = new Date(Date.now() + 12 * 3600 * 1000).toISOString();

  SEED_PRODUCTS.forEach((product, index) => {
    const declared = product.images ?? [1, 2, 3].map((n) => `/images/products/${product.slug}-${n}.jpg`);
    const onDisk = declared.filter((src) => existsSync(path.join(process.cwd(), "public", src)));
    const images = onDisk.length ? onDisk : ["/images/placeholder.png"];
    imagesBySlug[product.slug] = images[0];
    const result = insertProduct.run(
      product.sku,
      product.name,
      product.slug,
      product.brand,
      categoryIds[product.category],
      product.short,
      product.description,
      JSON.stringify(product.highlights),
      JSON.stringify(product.specs),
      JSON.stringify(images),
      product.price,
      product.comparePrice ?? null,
      product.costPrice ?? null,
      product.stock,
      product.rating,
      product.ratingCount,
      product.sold,
      product.featured ? 1 : 0,
      product.flash ? 1 : 0,
      product.flash ? (index % 2 === 0 ? flashEnd : flashEnd2) : null,
      product.freeShipping ? 1 : 0,
      product.warranty ?? null,
      JSON.stringify(product.tags),
      daysAgo(between(20, 90)),
      now,
    );
    productIds[product.slug] = Number(result.lastInsertRowid);
  });

  // ── Reviews ────────────────────────────────────────────────────────────
  const insertReview = db.prepare(
    `INSERT INTO reviews (product_id, user_id, author_name, rating, title, body, status, verified_purchase, helpful_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'APPROVED', ?, ?, ?)`,
  );
  for (const slug of Object.keys(productIds)) {
    const count = between(2, 5);
    const used = new Set<number>();
    for (let i = 0; i < count; i += 1) {
      let index = between(0, REVIEW_POOL.length - 1);
      while (used.has(index)) index = (index + 1) % REVIEW_POOL.length;
      used.add(index);
      const review = REVIEW_POOL[index];
      insertReview.run(
        productIds[slug],
        null,
        review.name,
        review.rating,
        review.title,
        review.body,
        1,
        between(0, 24),
        daysAgo(between(1, 60)),
      );
    }
  }

  // ── Coupons ────────────────────────────────────────────────────────────
  const insertCoupon = db.prepare(
    `INSERT INTO coupons (code, description, type, value, min_subtotal, max_discount, usage_limit, used_count, expires_at, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
  );
  for (const coupon of SEED_COUPONS) {
    insertCoupon.run(
      coupon.code,
      coupon.description,
      coupon.type,
      coupon.value,
      coupon.min_subtotal,
      coupon.max_discount,
      coupon.usage_limit,
      between(4, 42),
      new Date(Date.now() + 60 * 86400000).toISOString(),
    );
  }

  // ── Orders ─────────────────────────────────────────────────────────────
  const allCustomers = Object.entries(userIds).filter(([email]) => email.endsWith("@example.com") || email === "customer@morgandeals.com");
  const statusPlan: Array<{ status: string; payment: string; count: number }> = [
    { status: "DELIVERED", payment: "PAID", count: 14 },
    { status: "IN_TRANSIT", payment: "PAID", count: 3 },
    { status: "AWAITING_PICKUP", payment: "PAID", count: 2 },
    { status: "PROCESSING", payment: "PAID", count: 3 },
    { status: "PENDING_PAYMENT", payment: "PENDING", count: 3 },
    { status: "CANCELLED", payment: "FAILED", count: 2 },
    { status: "REFUNDED", payment: "REFUNDED", count: 1 },
  ];

  const insertOrder = db.prepare(
    `INSERT INTO orders (reference, user_id, customer_name, customer_email, customer_phone, status, payment_status,
      subtotal, discount_total, shipping_total, total, currency, coupon_code, delivery_method, payment_channel,
      customer_note, shipping_address, placed_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'GHS', ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertItem = db.prepare(
    `INSERT INTO order_items (order_id, product_id, name, slug, sku, image_url, unit_price, quantity, line_total)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertPayment = db.prepare(
    `INSERT INTO payments (order_id, provider, channel, amount, currency, status, client_reference, provider_reference, checkout_url, message, raw_response, paid_at, created_at)
     VALUES (?, 'hubtel', ?, ?, 'GHS', ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertDelivery = db.prepare(
    `INSERT INTO deliveries (order_id, provider, provider_reference, status, rider_name, rider_phone, vehicle, pickup_address, dropoff_address, distance_km, fee, eta_minutes, tracking_url, raw_response, created_at, updated_at)
     VALUES (?, 'ako', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', ?, ?)`,
  );
  const insertEvent = db.prepare(
    `INSERT INTO order_events (order_id, status, note, actor, created_at) VALUES (?, ?, ?, ?, ?)`,
  );

  const riders = [
    { name: "Kwesi Ampofo", phone: "+233 24 909 1122", vehicle: "Motorbike · GT 4821-24" },
    { name: "Fatima Abdulai", phone: "+233 20 808 3344", vehicle: "Motorbike · AS 7710-23" },
    { name: "Daniel Ofori", phone: "+233 27 707 5566", vehicle: "Motorbike · GR 2094-24" },
    { name: "Gifty Nyarko", phone: "+233 26 606 7788", vehicle: "Bicycle · Cargo" },
  ];

  let orderIndex = 0;
  for (const plan of statusPlan) {
    for (let i = 0; i < plan.count; i += 1) {
      orderIndex += 1;
      const [email, userId] = pick(allCustomers);
      const customer = SEED_CUSTOMERS.find((c) => c.email === email) ?? {
        firstName: "Kwabena",
        lastName: "Asare",
        phone: "+233 24 555 0192",
        city: "Kumasi",
        region: "Ashanti",
      };
      const ageDays = plan.status === "DELIVERED" ? between(2, 75) : between(0, 6);
      const placedAt = new Date(Date.now() - ageDays * 86400000 - between(1, 20) * 3600000);
      const reference = orderRef(placedAt, orderIndex);

      const lineCount = between(1, 3);
      const chosen = new Set<string>();
      const lines: Array<{ slug: string; qty: number }> = [];
      while (chosen.size < lineCount) {
        const slug = pick(Object.keys(productIds));
        if (chosen.has(slug)) continue;
        chosen.add(slug);
        lines.push({ slug, qty: between(1, 2) });
      }

      const productRows = lines.map((line) => {
        const product = SEED_PRODUCTS.find((p) => p.slug === line.slug)!;
        return {
          product,
          qty: line.qty,
          id: productIds[line.slug],
          lineTotal: product.price * line.qty,
        };
      });

      const subtotal = productRows.reduce((sum, row) => sum + row.lineTotal, 0);
      const useCoupon = rand() > 0.65;
      const couponCode = useCoupon ? pick(SEED_COUPONS).code : null;
      const discount = useCoupon ? Math.round(subtotal * 0.1 * 100) / 100 : 0;
      const shipping = subtotal >= 500 ? 0 : 25;
      const total = Math.round((subtotal - discount + shipping) * 100) / 100;
      const paymentChannel = pick(["mtn-momo", "card", "telecel-cash", "cash-on-delivery"]);
      const deliveryMethod = shipping === 0 ? "standard" : pick(["standard", "express"]);

      const orderResult = insertOrder.run(
        reference,
        userId,
        `${customer.firstName} ${customer.lastName}`,
        email,
        customer.phone,
        plan.status,
        plan.payment,
        subtotal,
        discount,
        shipping,
        total,
        couponCode,
        deliveryMethod,
        paymentChannel,
        rand() > 0.8 ? "Please call before delivery." : null,
        JSON.stringify({
          recipient_name: `${customer.firstName} ${customer.lastName}`,
          phone: customer.phone,
          line1: pick(["House 12, Block C", "Apartment 4B, Ridge Court", "No. 27 Adum Road"]),
          area: pick(["Ahodwo", "Asokwa", "East Legon", "Anaji"]),
          city: customer.city,
          region: customer.region,
          landmark: "Opposite the Shell station",
        }),
        placedAt.toISOString().slice(0, 19).replace("T", " "),
        placedAt.toISOString().slice(0, 19).replace("T", " "),
      );
      const orderId = Number(orderResult.lastInsertRowid);

      for (const row of productRows) {
        insertItem.run(
          orderId,
          row.id,
          row.product.name,
          row.product.slug,
          row.product.sku,
          imagesBySlug[row.product.slug] ?? "/images/placeholder.png",
          row.product.price,
          row.qty,
          row.lineTotal,
        );
      }

      const paymentStatus =
        plan.payment === "PAID" ? "SUCCESS" : plan.payment === "REFUNDED" ? "REFUNDED" : plan.payment === "FAILED" ? "FAILED" : "PENDING";
      insertPayment.run(
        orderId,
        paymentChannel === "cash-on-delivery" ? "cash" : paymentChannel === "card" ? "card" : "mobile-money",
        total,
        paymentStatus,
        `MD-PAY-${reference}`,
        `HUB-${Math.floor(rand() * 1e9)}`,
        paymentStatus === "SUCCESS" ? `https://pay.hubtel.com/checkout/${Math.floor(rand() * 1e8)}` : null,
        paymentStatus === "SUCCESS" ? "Payment approved" : paymentStatus === "FAILED" ? "Payment declined by provider" : "Awaiting customer authorisation",
        JSON.stringify({ sandbox: true, channel: paymentChannel }),
        plan.payment === "PAID" || plan.payment === "REFUNDED" ? placedAt.toISOString().slice(0, 19).replace("T", " ") : null,
        placedAt.toISOString().slice(0, 19).replace("T", " "),
      );

      insertEvent.run(orderId, "PENDING_PAYMENT", "Order placed", "customer", placedAt.toISOString().slice(0, 19).replace("T", " "));
      if (plan.payment === "PAID") {
        insertEvent.run(orderId, "PAID", `Payment confirmed via ${paymentChannel}`, "hubtel", placedAt.toISOString().slice(0, 19).replace("T", " "));
        insertEvent.run(orderId, "PROCESSING", "Order accepted and being packed", "system", placedAt.toISOString().slice(0, 19).replace("T", " "));
      }
      if (["AWAITING_PICKUP", "IN_TRANSIT", "DELIVERED"].includes(plan.status)) {
        const rider = pick(riders);
        const deliveryStatus = plan.status === "DELIVERED" ? "DELIVERED" : plan.status === "IN_TRANSIT" ? "IN_TRANSIT" : "ASSIGNED";
        insertDelivery.run(
          orderId,
          `AKO-${Math.floor(rand() * 1e6)}`,
          deliveryStatus,
          rider.name,
          rider.phone,
          rider.vehicle,
          "Morgan Deals Fulfilment Hub, Adum, Kumasi",
          `${customer.city}, ${customer.region}`,
          Math.round(between(30, 260) / 10 * 10) / 10,
          shipping === 0 ? 25 : shipping,
          between(35, 180),
          `https://track.ako.africa/${Math.floor(rand() * 1e8)}`,
          placedAt.toISOString().slice(0, 19).replace("T", " "),
          placedAt.toISOString().slice(0, 19).replace("T", " "),
        );
        insertEvent.run(orderId, "AWAITING_PICKUP", `Rider ${rider.name} assigned via Ako`, "ako", placedAt.toISOString().slice(0, 19).replace("T", " "));
        if (plan.status !== "AWAITING_PICKUP") {
          insertEvent.run(orderId, "IN_TRANSIT", "Package picked up and on the way", "ako", placedAt.toISOString().slice(0, 19).replace("T", " "));
        }
        if (plan.status === "DELIVERED") {
          insertEvent.run(orderId, "DELIVERED", "Delivered and signed for", "ako", placedAt.toISOString().slice(0, 19).replace("T", " "));
        }
      }
      if (plan.status === "CANCELLED") {
        insertEvent.run(orderId, "CANCELLED", "Cancelled — payment could not be completed", "system", placedAt.toISOString().slice(0, 19).replace("T", " "));
      }
      if (plan.status === "REFUNDED") {
        insertEvent.run(orderId, "REFUNDED", "Refund processed to original payment method", "admin", placedAt.toISOString().slice(0, 19).replace("T", " "));
      }
    }
  }

  // ── Newsletter + audit trail ───────────────────────────────────────────
  const insertSubscriber = db.prepare("INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)");
  for (const customer of SEED_CUSTOMERS) insertSubscriber.run(customer.email);

  db.prepare(
    "INSERT INTO audit_logs (actor_id, actor_email, action, entity, entity_id, metadata, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    userIds["admin@morgandeals.com"],
    "admin@morgandeals.com",
    "STORE_SEEDED",
    "settings",
    null,
    JSON.stringify({ catalog: SEED_PRODUCTS.length, categories: SEED_CATEGORIES.length }),
    "127.0.0.1",
    now,
  );

  insertSetting.run("seed_version", SEED_VERSION, 0);
}
