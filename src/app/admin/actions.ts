"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { execute, queryOne, transaction } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { setSetting, getHubtelConfig, getAkoConfig } from "@/lib/settings";
import { createPaymentProvider } from "@/lib/payments";
import { getDeliveryQuote } from "@/lib/delivery/ako";
import {
  cancelOrder,
  dispatchOrder,
  refundOrder,
  setOrderStatus,
} from "@/lib/services/orders";
import { couponSchema, productSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";

export interface ActionState {
  success?: string;
  error?: string;
  data?: Record<string, unknown>;
}

function log(actor: { id: number; email: string }, action: string, entity: string, entityId: string | null, metadata?: unknown) {
  execute(
    "INSERT INTO audit_logs (actor_id, actor_email, action, entity, entity_id, metadata, ip) VALUES (?, ?, ?, ?, ?, ?, 'server')",
    [actor.id, actor.email, action, entity, entityId, JSON.stringify(metadata ?? {})],
  );
}

// ── Products ────────────────────────────────────────────────────────────────

export async function saveProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin("ADMIN");
  if (!can(actor.role, "products:write")) return { error: "You do not have permission to edit products." };

  const id = formData.get("id") ? Number(formData.get("id")) : null;

  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    sku: formData.get("sku"),
    slug: formData.get("slug") || undefined,
    brand: formData.get("brand") || null,
    categoryId: formData.get("categoryId"),
    price: formData.get("price"),
    comparePrice: formData.get("comparePrice") || null,
    costPrice: formData.get("costPrice") || null,
    stock: formData.get("stock"),
    shortDescription: formData.get("shortDescription") || null,
    description: formData.get("description") || null,
    highlights: formData.get("highlights") || null,
    images: formData.get("images") || null,
    status: formData.get("status") || "ACTIVE",
    isFeatured: formData.get("isFeatured") === "on",
    isFlashSale: formData.get("isFlashSale") === "on",
    freeShipping: formData.get("freeShipping") === "on",
    warranty: formData.get("warranty") || null,
    seller: formData.get("seller") || null,
    lowStockThreshold: formData.get("lowStockThreshold") || 5,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the product details" };
  }

  const data = parsed.data;
  const slug = data.slug ? slugify(data.slug) : slugify(data.name);
  const images = (data.images ?? "")
    .split(/[\n,]/)
    .map((value) => value.trim())
    .filter(Boolean);
  const highlights = (data.highlights ?? "")
    .split("\n")
    .map((value) => value.trim())
    .filter(Boolean);

  const duplicateSlug = queryOne<{ id: number }>("SELECT id FROM products WHERE slug = ? AND id != ?", [slug, id ?? 0]);
  if (duplicateSlug) return { error: "A product with this URL slug already exists." };

  const duplicateSku = queryOne<{ id: number }>("SELECT id FROM products WHERE sku = ? AND id != ?", [data.sku, id ?? 0]);
  if (duplicateSku) return { error: "A product with this SKU already exists." };

  if (id) {
    execute(
      `UPDATE products SET name = ?, slug = ?, sku = ?, brand = ?, category_id = ?, price = ?, compare_price = ?,
        cost_price = ?, stock = ?, short_description = ?, description = ?, highlights = ?, images = ?, status = ?,
        is_featured = ?, is_flash_sale = ?, free_shipping = ?, warranty = ?, seller = ?, low_stock_threshold = ?,
        updated_at = datetime('now') WHERE id = ?`,
      [
        data.name,
        slug,
        data.sku,
        data.brand ?? null,
        data.categoryId,
        data.price,
        data.comparePrice ?? null,
        data.costPrice ?? null,
        data.stock,
        data.shortDescription ?? null,
        data.description ?? null,
        JSON.stringify(highlights),
        JSON.stringify(images.length ? images : [`/images/placeholder.png`]),
        data.status,
        data.isFeatured ? 1 : 0,
        data.isFlashSale ? 1 : 0,
        data.freeShipping ? 1 : 0,
        data.warranty ?? null,
        data.seller ?? "Morgan Deals",
        data.lowStockThreshold ?? 5,
        id,
      ],
    );
    log(actor, "PRODUCT_UPDATED", "product", String(id), { name: data.name });
    revalidatePath("/admin/products");
    revalidatePath(`/product/${slug}`);
    return { success: "Product updated" };
  }

  const result = execute(
    `INSERT INTO products (name, slug, sku, brand, category_id, price, compare_price, cost_price, stock,
      short_description, description, highlights, images, status, is_featured, is_flash_sale, free_shipping,
      warranty, seller, low_stock_threshold)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      slug,
      data.sku,
      data.brand ?? null,
      data.categoryId,
      data.price,
      data.comparePrice ?? null,
      data.costPrice ?? null,
      data.stock,
      data.shortDescription ?? null,
      data.description ?? null,
      JSON.stringify(highlights),
      JSON.stringify(images.length ? images : [`/images/placeholder.png`]),
      data.status,
      data.isFeatured ? 1 : 0,
      data.isFlashSale ? 1 : 0,
      data.freeShipping ? 1 : 0,
      data.warranty ?? null,
      data.seller ?? "Morgan Deals",
      data.lowStockThreshold ?? 5,
    ],
  );

  log(actor, "PRODUCT_CREATED", "product", String(result.lastInsertRowid), { name: data.name });
  revalidatePath("/admin/products");
  revalidatePath("/products");
  return { success: `Product created (${slug})` };
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin("ADMIN");
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) return;
  execute("UPDATE products SET status = 'ARCHIVED', updated_at = datetime('now') WHERE id = ?", [id]);
  log(actor, "PRODUCT_ARCHIVED", "product", String(id));
  revalidatePath("/admin/products");
}

export async function updateStockAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin("STAFF");
  const id = Number(formData.get("id"));
  const stock = Number(formData.get("stock"));
  if (!Number.isFinite(id) || !Number.isFinite(stock)) return;
  execute("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?", [Math.max(0, stock), id]);
  log(actor, "STOCK_UPDATED", "product", String(id), { stock });
  revalidatePath("/admin/products");
}

// ── Orders ──────────────────────────────────────────────────────────────────

export async function updateOrderStatusAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin("STAFF");
  const orderId = Number(formData.get("orderId"));
  const status = String(formData.get("status")) as OrderStatus;
  const note = String(formData.get("note") ?? "");
  if (!Number.isFinite(orderId) || !status) return;
  setOrderStatus(orderId, status, note || `Status changed to ${status.replace(/_/g, " ").toLowerCase()}`, actor.email);
  log(actor, "ORDER_STATUS", "order", String(orderId), { status });
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
}

export async function dispatchOrderAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin("STAFF");
  const orderId = Number(formData.get("orderId"));
  if (!Number.isFinite(orderId)) return;
  const result = await dispatchOrder(orderId, actor.email);
  log(actor, "ORDER_DISPATCHED", "order", String(orderId), { ok: result.ok, message: result.message });
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/deliveries");
}

export async function cancelOrderAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin("STAFF");
  const orderId = Number(formData.get("orderId"));
  const reason = String(formData.get("reason") ?? "Cancelled by admin");
  if (!Number.isFinite(orderId)) return;
  cancelOrder(orderId, reason, actor.email);
  log(actor, "ORDER_CANCELLED", "order", String(orderId), { reason });
  revalidatePath(`/admin/orders/${orderId}`);
}

export async function refundOrderAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin("ADMIN");
  const orderId = Number(formData.get("orderId"));
  const reason = String(formData.get("reason") ?? "Refund approved by admin");
  if (!Number.isFinite(orderId)) return;
  const result = await refundOrder(orderId, reason, actor.email);
  log(actor, result.ok ? "ORDER_REFUNDED" : "ORDER_REFUND_FAILED", "order", String(orderId), {
    reason,
    message: result.message,
  });
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/payments");
}

// ── Categories ──────────────────────────────────────────────────────────────

export async function saveCategoryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin("ADMIN");
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Category name is required"),
      icon: z.string().trim().max(40).optional(),
      image: z.string().trim().max(300).optional(),
      description: z.string().trim().max(300).optional(),
      sort: z.coerce.number().int().min(0).default(0),
    })
    .safeParse({
      name: formData.get("name"),
      icon: formData.get("icon") || undefined,
      image: formData.get("image") || undefined,
      description: formData.get("description") || undefined,
      sort: formData.get("sort") || 0,
    });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid category" };

  const id = formData.get("id") ? Number(formData.get("id")) : null;
  const slug = slugify(parsed.data.name);

  try {
    if (id) {
      execute(
        "UPDATE categories SET name = ?, slug = ?, icon = ?, image_url = ?, description = ?, sort_order = ? WHERE id = ?",
        [parsed.data.name, slug, parsed.data.icon ?? null, parsed.data.image ?? null, parsed.data.description ?? null, parsed.data.sort, id],
      );
      log(actor, "CATEGORY_UPDATED", "category", String(id));
    } else {
      const result = execute(
        "INSERT INTO categories (name, slug, icon, image_url, description, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
        [parsed.data.name, slug, parsed.data.icon ?? null, parsed.data.image ?? null, parsed.data.description ?? null, parsed.data.sort],
      );
      log(actor, "CATEGORY_CREATED", "category", String(result.lastInsertRowid));
    }
  } catch {
    return { error: "A category with that name already exists." };
  }

  revalidatePath("/admin/categories");
  revalidatePath("/");
  return { success: id ? "Category updated" : "Category created" };
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin("ADMIN");
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) return;
  const products = queryOne<{ count: number }>("SELECT COUNT(*) as count FROM products WHERE category_id = ?", [id]);
  if ((products?.count ?? 0) > 0) {
    execute("UPDATE categories SET is_active = 0 WHERE id = ?", [id]);
  } else {
    execute("DELETE FROM categories WHERE id = ?", [id]);
  }
  log(actor, "CATEGORY_DELETED", "category", String(id));
  revalidatePath("/admin/categories");
}

// ── Coupons ─────────────────────────────────────────────────────────────────

export async function saveCouponAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin("ADMIN");
  if (!can(actor.role, "coupons:write")) return { error: "You do not have permission to manage coupons." };

  const parsed = couponSchema.safeParse({
    code: formData.get("code"),
    description: formData.get("description") || null,
    type: formData.get("type"),
    value: formData.get("value"),
    minSubtotal: formData.get("minSubtotal") || 0,
    maxDiscount: formData.get("maxDiscount") || null,
    usageLimit: formData.get("usageLimit") || null,
    expiresAt: formData.get("expiresAt") || null,
    isActive: true,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid coupon" };
  const data = parsed.data;

  const existing = queryOne<{ id: number }>("SELECT id FROM coupons WHERE UPPER(code) = ?", [data.code]);
  if (existing) {
    execute(
      `UPDATE coupons SET description = ?, type = ?, value = ?, min_subtotal = ?, max_discount = ?, usage_limit = ?,
        expires_at = ?, is_active = 1 WHERE id = ?`,
      [data.description ?? null, data.type, data.value, data.minSubtotal, data.maxDiscount ?? null, data.usageLimit ?? null, data.expiresAt ?? null, existing.id],
    );
    log(actor, "COUPON_UPDATED", "coupon", String(existing.id), { code: data.code });
  } else {
    execute(
      `INSERT INTO coupons (code, description, type, value, min_subtotal, max_discount, usage_limit, expires_at, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [data.code, data.description ?? null, data.type, data.value, data.minSubtotal, data.maxDiscount ?? null, data.usageLimit ?? null, data.expiresAt ?? null],
    );
    log(actor, "COUPON_CREATED", "coupon", data.code);
  }

  revalidatePath("/admin/coupons");
  return { success: `Coupon ${data.code} saved` };
}

export async function toggleCouponAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin("ADMIN");
  const id = Number(formData.get("id"));
  const active = formData.get("active") === "1";
  if (!Number.isFinite(id)) return;
  execute("UPDATE coupons SET is_active = ? WHERE id = ?", [active ? 0 : 1, id]);
  log(actor, "COUPON_TOGGLED", "coupon", String(id), { active: !active });
  revalidatePath("/admin/coupons");
}

// ── Reviews ─────────────────────────────────────────────────────────────────

export async function moderateReviewAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin("STAFF");
  if (!can(actor.role, "reviews:moderate")) return;
  const id = Number(formData.get("id"));
  const action = String(formData.get("action"));
  if (!Number.isFinite(id)) return;

  if (action === "approve") execute("UPDATE reviews SET status = 'APPROVED' WHERE id = ?", [id]);
  else if (action === "reject") execute("UPDATE reviews SET status = 'REJECTED' WHERE id = ?", [id]);
  else execute("DELETE FROM reviews WHERE id = ?", [id]);

  log(actor, `REVIEW_${action.toUpperCase()}`, "review", String(id));
  revalidatePath("/admin/reviews");
}

// ── Integrations ────────────────────────────────────────────────────────────

export async function saveIntegrationsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin("SUPER_ADMIN");
  if (!can(actor.role, "integrations:write")) return { error: "Only a super admin can change integration keys." };

  const read = (name: string) => String(formData.get(name) ?? "").trim();

  // Secrets are write-only: an empty field means "keep the stored value", so the
  // key never has to travel back to the browser to be re-submitted.
  const writeIfPresent = (key: string, name: string) => {
    const value = read(name);
    if (value) setSetting(key, value, true);
  };

  writeIfPresent("hubtel_client_id", "hubtelClientId");
  writeIfPresent("hubtel_client_secret", "hubtelClientSecret");
  writeIfPresent("hubtel_merchant_account", "hubtelMerchantAccount");
  writeIfPresent("hubtel_disbursement_account", "hubtelDisbursementAccount");
  setSetting("hubtel_callback_url", read("hubtelCallbackUrl"));
  setSetting("hubtel_base_url", read("hubtelBaseUrl") || "https://rmp.sandbox.hubtel.com");
  setSetting("hubtel_checkout_base_url", read("hubtelCheckoutBaseUrl") || "https://payproxyapi.hubtel.com");
  setSetting("hubtel_status_base_url", read("hubtelStatusBaseUrl") || "https://api-txnstatus.hubtel.com");
  setSetting("hubtel_force_simulator", formData.get("forceSimulator") === "on" ? "true" : "false");

  writeIfPresent("ako_api_key", "akoApiKey");
  writeIfPresent("ako_api_secret", "akoApiSecret");
  setSetting("ako_base_url", read("akoBaseUrl") || "https://api.ako.africa/v1");
  writeIfPresent("ako_webhook_secret", "akoWebhookSecret");

  if (formData.get("clearHubtel") === "on") {
    for (const key of ["hubtel_client_id", "hubtel_client_secret", "hubtel_merchant_account"]) {
      setSetting(key, "", true);
    }
  }
  if (formData.get("clearAko") === "on") {
    for (const key of ["ako_api_key", "ako_api_secret", "ako_webhook_secret"]) setSetting(key, "", true);
  }

  log(actor, "INTEGRATIONS_UPDATED", "settings", null);
  revalidatePath("/admin/integrations");
  revalidatePath("/checkout");

  const hubtel = getHubtelConfig();
  const ako = getAkoConfig();
  return {
    success: `Saved. Hubtel: ${hubtel.configured ? `${hubtel.environment ?? "live"} keys · ${hubtel.mode}` : "not configured"}${
      hubtel.forceSimulator ? " (simulator forced)" : ""
    } · Ako: ${ako.configured ? `${ako.environment ?? "live"} keys · ${ako.mode}` : "not configured"}`,
  };
}

export async function testIntegrationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin("SUPER_ADMIN");
  const provider = String(formData.get("provider"));

  if (provider === "hubtel") {
    const config = getHubtelConfig();
    if (!config.configured) {
      return { error: "Hubtel credentials are missing. Add Client ID, Client Secret and Merchant Account first." };
    }
    if (config.forceSimulator) {
      return { error: "The simulator is forced on — turn it off before testing live calls." };
    }

    const hubtel = createPaymentProvider();
    const result = await hubtel.initiate({
      amount: 1,
      currency: "GHS",
      clientReference: `MD-TEST-${Date.now()}`,
      description: "Morgan Deals connection test",
      channel: "mtn-momo",
      customer: { name: "Morgan Test", email: "test@morgandeals.com", phone: "+233240000000" },
      callbackUrl: config.callbackUrl,
      returnUrl: config.callbackUrl,
    });

    if (result.mode === "live" && !result.simulated) {
      return {
        success: `Hubtel ${config.environment ?? "live"} API reached — ${result.message}${
          result.checkoutUrl ? " (checkout link returned)" : ""
        }`,
      };
    }
    return { error: `Hubtel could not be reached: ${result.message}` };
  }

  if (provider === "ako") {
    const config = getAkoConfig();
    const quote = await getDeliveryQuote({
      pickup: { address: "Morgan Deals Hub, Kumasi" },
      dropoff: { address: "Ahodwo, Kumasi", city: "Kumasi", region: "Ashanti" },
    });
    return quote.mode === "live"
      ? {
          success: `Ako ${config.environment ?? "live"} API reached (quote GH₵ ${quote.fee.toFixed(2)}, ETA ${
            quote.etaMinutes
          } mins)`,
        }
      : { error: `Ako could not be reached: ${quote.message}` };
  }

  return { error: "Unknown provider" };
}

// ── Store settings ──────────────────────────────────────────────────────────

export async function saveStoreSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin("SUPER_ADMIN");
  if (!can(actor.role, "settings:write")) return { error: "Only a super admin can change store settings." };

  const fields: Array<[string, string]> = [
    ["store_name", "storeName"],
    ["store_tagline", "tagline"],
    ["support_email", "supportEmail"],
    ["support_phone", "supportPhone"],
    ["whatsapp", "whatsapp"],
    ["store_address", "address"],
    ["store_hours", "storeHours"],
    ["announcement", "announcement"],
    ["vat_rate", "vatRate"],
    ["free_shipping_threshold", "freeShippingThreshold"],
    ["standard_delivery_fee", "standardFee"],
    ["express_delivery_fee", "expressFee"],
  ];

  for (const [key, field] of fields) {
    setSetting(key, String(formData.get(field) ?? "").trim());
  }

  log(actor, "STORE_SETTINGS_UPDATED", "settings", null);
  revalidatePath("/admin/settings");
  revalidatePath("/");
  return { success: "Store settings saved" };
}

// ── Team management (super admin) ───────────────────────────────────────────

export async function updateUserRoleAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin("SUPER_ADMIN");
  const userId = Number(formData.get("userId"));
  const role = String(formData.get("role"));
  if (!Number.isFinite(userId) || !["CUSTOMER", "STAFF", "ADMIN", "SUPER_ADMIN"].includes(role)) return;
  if (userId === actor.id) return; // never demote yourself
  execute("UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?", [role, userId]);
  log(actor, "USER_ROLE_UPDATED", "user", String(userId), { role });
  revalidatePath("/admin/users");
}

export async function toggleUserStatusAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin("SUPER_ADMIN");
  const userId = Number(formData.get("userId"));
  if (!Number.isFinite(userId) || userId === actor.id) return;
  const user = queryOne<{ status: string }>("SELECT status FROM users WHERE id = ?", [userId]);
  if (!user) return;
  const next = user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
  execute("UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?", [next, userId]);
  log(actor, "USER_STATUS_UPDATED", "user", String(userId), { status: next });
  revalidatePath("/admin/users");
}

export async function inviteTeamMemberAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireAdmin("SUPER_ADMIN");
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Enter a name"),
      email: z.string().trim().toLowerCase().email("Enter a valid email"),
      role: z.enum(["STAFF", "ADMIN", "SUPER_ADMIN"]),
      password: z.string().min(8, "Password must be at least 8 characters"),
    })
    .safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      role: formData.get("role"),
      password: formData.get("password"),
    });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" };

  const existing = queryOne<{ id: number }>("SELECT id FROM users WHERE email = ?", [parsed.data.email]);
  if (existing) return { error: "A user with this email already exists." };

  const { hashPassword } = await import("@/lib/auth/password");
  const [first_name, ...rest] = parsed.data.name.split(" ");
  const hash = await hashPassword(parsed.data.password);

  transaction((db) => {
    db.prepare(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, status, email_verified)
       VALUES (?, ?, ?, ?, ?, 'ACTIVE', 1)`,
    ).run(parsed.data.email, hash, first_name, rest.join(" ") || "—", parsed.data.role);
  });

  log(actor, "TEAM_MEMBER_INVITED", "user", parsed.data.email, { role: parsed.data.role });
  revalidatePath("/admin/users");
  return { success: `${parsed.data.name} added as ${parsed.data.role.replace("_", " ").toLowerCase()}` };
}
