import { query, queryOne } from "@/lib/db";

export interface KpiSummary {
  revenue: number;
  revenuePrev: number;
  orders: number;
  ordersPrev: number;
  customers: number;
  customersPrev: number;
  aov: number;
  aovPrev: number;
  pendingOrders: number;
  lowStock: number;
  outOfStock: number;
  refunds: number;
}

function pctChange(current: number, previous: number) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function getKpis(days = 30): KpiSummary {
  const currentStart = `datetime('now','-${days} day')`;
  const previousStart = `datetime('now','-${days * 2} day')`;

  const current = queryOne<{ revenue: number; orders: number; customers: number }>(
    `SELECT COALESCE(SUM(total),0) as revenue, COUNT(*) as orders,
            COUNT(DISTINCT COALESCE(user_id, customer_email)) as customers
     FROM orders WHERE payment_status = 'PAID' AND placed_at >= ${currentStart}`,
  );
  const previous = queryOne<{ revenue: number; orders: number; customers: number }>(
    `SELECT COALESCE(SUM(total),0) as revenue, COUNT(*) as orders,
            COUNT(DISTINCT COALESCE(user_id, customer_email)) as customers
     FROM orders WHERE payment_status = 'PAID' AND placed_at >= ${previousStart} AND placed_at < ${currentStart}`,
  );

  const pending = queryOne<{ count: number }>(
    `SELECT COUNT(*) as count FROM orders WHERE status NOT IN ('DELIVERED','CANCELLED','REFUNDED')`,
  );
  const lowStock = queryOne<{ count: number }>(
    `SELECT COUNT(*) as count FROM products WHERE stock > 0 AND stock <= low_stock_threshold AND status = 'ACTIVE'`,
  );
  const outOfStock = queryOne<{ count: number }>(
    `SELECT COUNT(*) as count FROM products WHERE stock = 0 AND status = 'ACTIVE'`,
  );
  const refunds = queryOne<{ count: number }>(
    `SELECT COUNT(*) as count FROM orders WHERE status = 'REFUNDED'`,
  );

  const revenue = current?.revenue ?? 0;
  const orders = current?.orders ?? 0;

  return {
    revenue,
    revenuePrev: pctChange(revenue, previous?.revenue ?? 0),
    orders,
    ordersPrev: pctChange(orders, previous?.orders ?? 0),
    customers: current?.customers ?? 0,
    customersPrev: pctChange(current?.customers ?? 0, previous?.customers ?? 0),
    aov: orders > 0 ? revenue / orders : 0,
    aovPrev: pctChange(orders > 0 ? revenue / orders : 0, (previous?.orders ?? 0) > 0 ? (previous?.revenue ?? 0) / (previous?.orders ?? 1) : 0),
    pendingOrders: pending?.count ?? 0,
    lowStock: lowStock?.count ?? 0,
    outOfStock: outOfStock?.count ?? 0,
    refunds: refunds?.count ?? 0,
  };
}

export interface SeriesPoint {
  label: string;
  date: string;
  revenue: number;
  orders: number;
}

export function getRevenueSeries(days = 14): SeriesPoint[] {
  const rows = query<{ date: string; revenue: number; orders: number }>(
    `SELECT date(placed_at) as date, COALESCE(SUM(total),0) as revenue, COUNT(*) as orders
     FROM orders WHERE payment_status = 'PAID' AND placed_at >= datetime('now','-${days} day')
     GROUP BY date(placed_at) ORDER BY date ASC`,
  );

  const map = new Map(rows.map((row) => [row.date, row]));
  const series: SeriesPoint[] = [];
  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date(Date.now() - index * 86400000).toISOString().slice(0, 10);
    const found = map.get(date);
    series.push({
      date,
      label: new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      revenue: found?.revenue ?? 0,
      orders: found?.orders ?? 0,
    });
  }
  return series;
}

export function getStatusBreakdown() {
  return query<{ status: string; count: number }>(
    "SELECT status, COUNT(*) as count FROM orders GROUP BY status ORDER BY count DESC",
  );
}

export function getChannelBreakdown() {
  return query<{ channel: string; count: number; revenue: number }>(
    `SELECT payment_channel as channel, COUNT(*) as count, COALESCE(SUM(total),0) as revenue
     FROM orders GROUP BY payment_channel ORDER BY revenue DESC`,
  );
}

export function getTopProducts(limit = 5) {
  return query<{ name: string; slug: string; image: string; units: number; revenue: number }>(
    `SELECT oi.name, oi.slug, oi.image_url as image, SUM(oi.quantity) as units, SUM(oi.line_total) as revenue
     FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE o.payment_status = 'PAID'
     GROUP BY oi.name, oi.slug, oi.image_url ORDER BY revenue DESC LIMIT ?`,
    [limit],
  );
}

export function getTopCategories(limit = 5) {
  return query<{ name: string; revenue: number; units: number }>(
    `SELECT c.name, COALESCE(SUM(oi.line_total),0) as revenue, COALESCE(SUM(oi.quantity),0) as units
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     JOIN products p ON p.id = oi.product_id
     JOIN categories c ON c.id = p.category_id
     WHERE o.payment_status = 'PAID'
     GROUP BY c.name ORDER BY revenue DESC LIMIT ?`,
    [limit],
  );
}

export function getLowStockProducts(limit = 8) {
  return query<{
    id: number;
    name: string;
    slug: string;
    stock: number;
    low_stock_threshold: number;
    images: string;
  }>(
    `SELECT id, name, slug, stock, low_stock_threshold, images FROM products
     WHERE stock <= low_stock_threshold AND status = 'ACTIVE'
     ORDER BY stock ASC LIMIT ?`,
    [limit],
  );
}

export function getRecentOrders(limit = 6) {
  return query<{
    id: number;
    reference: string;
    customer_name: string;
    total: number;
    status: string;
    payment_status: string;
    placed_at: string;
  }>(
    `SELECT id, reference, customer_name, total, status, payment_status, placed_at
     FROM orders ORDER BY placed_at DESC LIMIT ?`,
    [limit],
  );
}

export function getCustomerStats(limit = 20) {
  return query<{
    id: number;
    email: string;
    name: string;
    phone: string | null;
    orders: number;
    spent: number;
    last_order: string | null;
    created_at: string;
    status: string;
    role: string;
  }>(
    `SELECT u.id, u.email, u.first_name || ' ' || u.last_name as name, u.phone,
            COUNT(o.id) as orders,
            COALESCE(SUM(CASE WHEN o.payment_status = 'PAID' THEN o.total ELSE 0 END),0) as spent,
            MAX(o.placed_at) as last_order, u.created_at, u.status, u.role
     FROM users u LEFT JOIN orders o ON o.user_id = u.id
     GROUP BY u.id ORDER BY spent DESC, u.created_at DESC LIMIT ?`,
    [limit],
  );
}

export function getDeliveryStats() {
  return query<{ status: string; count: number; fees: number }>(
    "SELECT status, COUNT(*) as count, COALESCE(SUM(fee),0) as fees FROM deliveries GROUP BY status",
  );
}

export function getPaymentStats() {
  return query<{ status: string; count: number; total: number }>(
    "SELECT status, COUNT(*) as count, COALESCE(SUM(amount),0) as total FROM payments GROUP BY status",
  );
}

export function getConversionFunnel() {
  const orders = queryOne<{ placed: number; paid: number; delivered: number }>(
    `SELECT COUNT(*) as placed,
            SUM(CASE WHEN payment_status = 'PAID' THEN 1 ELSE 0 END) as paid,
            SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END) as delivered
     FROM orders`,
  );
  return {
    placed: orders?.placed ?? 0,
    paid: orders?.paid ?? 0,
    delivered: orders?.delivered ?? 0,
  };
}
