import { query, queryOne } from "@/lib/db";
import { getStoreConfig, getSettingNumber } from "@/lib/settings";
import type { CartTotals, Coupon, Product } from "@/lib/types";

export interface PricedLine {
  product: Product;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  image: string;
}

export interface PricingResult {
  lines: PricedLine[];
  totals: CartTotals;
  coupon: Coupon | null;
  errors: string[];
}

export type DeliveryMethod = "standard" | "express" | "pickup";

export function deliveryFeeFor(method: DeliveryMethod, subtotal: number) {
  const config = getStoreConfig();
  if (method === "pickup") return 0;
  if (subtotal >= config.freeShippingThreshold) return 0;
  return method === "express" ? config.expressFee : config.standardFee;
}

export function findCoupon(code: string): Coupon | null {
  return queryOne<Coupon>("SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND is_active = 1", [code.trim()]);
}

export function validateCoupon(coupon: Coupon | null, subtotal: number): { valid: boolean; discount: number; reason?: string } {
  if (!coupon) return { valid: false, discount: 0, reason: "Coupon not found" };
  const now = Date.now();
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) {
    return { valid: false, discount: 0, reason: "This coupon is not active yet" };
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) {
    return { valid: false, discount: 0, reason: "This coupon has expired" };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, discount: 0, reason: "This coupon has reached its usage limit" };
  }
  if (subtotal < coupon.min_subtotal) {
    return {
      valid: false,
      discount: 0,
      reason: `Spend at least GH₵ ${coupon.min_subtotal.toFixed(2)} to use this coupon`,
    };
  }

  let discount = 0;
  if (coupon.type === "PERCENT") {
    discount = (subtotal * coupon.value) / 100;
    if (coupon.max_discount) discount = Math.min(discount, coupon.max_discount);
  } else if (coupon.type === "FIXED") {
    discount = Math.min(coupon.value, subtotal);
  }
  return { valid: true, discount: Math.round(discount * 100) / 100 };
}

/**
 * Re-prices a cart against the database — never trust client-side prices.
 */
export function priceCart(
  items: Array<{ productId: number; quantity: number }>,
  options: { couponCode?: string | null; deliveryMethod?: DeliveryMethod } = {},
): PricingResult {
  const { couponCode = null, deliveryMethod = "standard" } = options;
  const errors: string[] = [];
  const lines: PricedLine[] = [];

  for (const item of items) {
    const quantity = Math.max(1, Math.min(20, Math.floor(item.quantity)));
    const product = queryOne<Product>(
      "SELECT * FROM products WHERE id = ? AND status = 'ACTIVE'",
      [item.productId],
    );
    if (!product) {
      errors.push(`A product in your cart is no longer available.`);
      continue;
    }
    if (product.stock < quantity) {
      errors.push(`${product.name} — only ${product.stock} left in stock.`);
      continue;
    }
    // Rows come straight from SQLite, so JSON columns are still strings.
    const rawImages = product.images as unknown;
    const images = Array.isArray(rawImages)
      ? (rawImages as string[])
      : (JSON.parse((rawImages as string) || "[]") as string[]);
    lines.push({
      product,
      quantity,
      unitPrice: product.price,
      lineTotal: Math.round(product.price * quantity * 100) / 100,
      image: images[0] ?? "",
    });
  }

  const subtotal = Math.round(lines.reduce((sum, line) => sum + line.lineTotal, 0) * 100) / 100;
  const coupon = couponCode ? findCoupon(couponCode) : null;
  const couponCheck = coupon ? validateCoupon(coupon, subtotal) : { valid: false, discount: 0 };
  if (couponCode && !couponCheck.valid) {
    errors.push(couponCheck.reason ?? "Coupon cannot be applied");
  }

  let shipping = deliveryFeeFor(deliveryMethod, subtotal);
  if (couponCheck.valid && coupon?.type === "FREE_SHIPPING") {
    shipping = 0;
  }

  const discount = couponCheck.valid && coupon?.type !== "FREE_SHIPPING" ? couponCheck.discount : 0;
  const total = Math.round((subtotal - discount + shipping) * 100) / 100;

  return {
    lines,
    totals: {
      subtotal,
      discount,
      shipping,
      total: Math.max(0, total),
      itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    },
    coupon: couponCheck.valid ? coupon : null,
    errors,
  };
}

export function vatRate() {
  return getSettingNumber("vat_rate", 0);
}

/** Recent sales velocity used to show "X sold" and stock urgency. */
export function salesVelocity(productIds: number[]) {
  if (productIds.length === 0) return {};
  const placeholders = productIds.map(() => "?").join(",");
  const rows = query<{ product_id: number; qty: number }>(
    `SELECT oi.product_id, SUM(oi.quantity) as qty
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE oi.product_id IN (${placeholders}) AND o.placed_at >= datetime('now','-7 day')
     GROUP BY oi.product_id`,
    productIds,
  );
  return Object.fromEntries(rows.map((row) => [row.product_id, row.qty]));
}
