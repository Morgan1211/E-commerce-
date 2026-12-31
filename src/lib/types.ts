/** Shared domain types for Morgan Deals. */

export type Role = "CUSTOMER" | "STAFF" | "ADMIN" | "SUPER_ADMIN";

export type ProductStatus = "ACTIVE" | "DRAFT" | "ARCHIVED";

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "PROCESSING"
  | "PACKED"
  | "AWAITING_PICKUP"
  | "DISPATCHED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export type DeliveryStatus =
  | "PENDING"
  | "ASSIGNED"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "FAILED"
  | "CANCELLED";

export type PaymentChannel =
  | "mtn-momo"
  | "telecel-cash"
  | "at-money"
  | "card"
  | "cash-on-delivery"
  | "bank-transfer";

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  image_url: string | null;
  parent_id: number | null;
  sort_order: number;
  is_featured: number;
  is_active: number;
  product_count?: number;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  slug: string;
  brand: string | null;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  short_description: string | null;
  description: string | null;
  highlights: string[];
  specs: Record<string, string>;
  images: string[];
  price: number;
  compare_price: number | null;
  cost_price: number | null;
  stock: number;
  low_stock_threshold: number;
  rating_avg: number;
  rating_count: number;
  sold_count: number;
  status: ProductStatus;
  is_featured: number;
  is_flash_sale: number;
  flash_ends_at: string | null;
  free_shipping: number;
  warranty: string | null;
  seller: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: number;
  product_id: number;
  user_id: number | null;
  author_name: string;
  rating: number;
  title: string | null;
  body: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  verified_purchase: number;
  helpful_count: number;
  created_at: string;
}

export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  role: Role;
  status: "ACTIVE" | "SUSPENDED";
  avatar_url: string | null;
  email_verified: number;
  created_at: string;
  last_login_at: string | null;
}

export interface Address {
  id: number;
  user_id: number | null;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  area: string | null;
  city: string;
  region: string;
  landmark: string | null;
  is_default: number;
  created_at: string;
}

export interface Coupon {
  id: number;
  code: string;
  description: string | null;
  type: "PERCENT" | "FIXED" | "FREE_SHIPPING";
  value: number;
  min_subtotal: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: number;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  name: string;
  slug: string | null;
  sku: string;
  image_url: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
  id: number;
  reference: string;
  user_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  total: number;
  currency: string;
  coupon_code: string | null;
  delivery_method: string;
  payment_channel: string;
  customer_note: string | null;
  shipping_address: ShippingAddress;
  placed_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface ShippingAddress {
  recipient_name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  area?: string | null;
  city: string;
  region: string;
  landmark?: string | null;
}

export interface Payment {
  id: number;
  order_id: number;
  provider: string;
  channel: string;
  amount: number;
  currency: string;
  status: "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";
  client_reference: string;
  provider_reference: string | null;
  checkout_url: string | null;
  message: string | null;
  raw_response: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface Delivery {
  id: number;
  order_id: number;
  provider: string;
  provider_reference: string | null;
  status: DeliveryStatus;
  rider_name: string | null;
  rider_phone: string | null;
  vehicle: string | null;
  pickup_address: string | null;
  dropoff_address: string | null;
  distance_km: number | null;
  fee: number;
  eta_minutes: number | null;
  tracking_url: string | null;
  quote_id: string | null;
  raw_response: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderEvent {
  id: number;
  order_id: number;
  status: string;
  note: string | null;
  actor: string;
  created_at: string;
}

export interface CartLine {
  productId: number;
  slug: string;
  name: string;
  image: string;
  price: number;
  comparePrice?: number | null;
  quantity: number;
  stock: number;
  seller?: string | null;
}

export interface CartTotals {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  itemCount: number;
}

export interface DashboardMetrics {
  revenue: number;
  revenueDelta: number;
  orders: number;
  ordersDelta: number;
  customers: number;
  customersDelta: number;
  aov: number;
  aovDelta: number;
  pendingOrders: number;
  lowStock: number;
  outOfStock: number;
  conversionRate: number;
}
