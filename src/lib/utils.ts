import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const CURRENCY = "GHS";

export function formatMoney(amount: number, opts: { compact?: boolean; decimals?: boolean } = {}) {
  const { compact = false, decimals = true } = opts;
  if (compact && Math.abs(amount) >= 1000) {
    const formatted = new Intl.NumberFormat("en-GH", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount);
    return `GH₵${formatted}`;
  }
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  })
    .format(amount)
    .replace("GH₵", "GH₵ ")
    .replace(/\s+/g, " ");
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("en-GH").format(value);
}

export function formatDate(value: string | Date | null | undefined, style: "short" | "long" | "relative" = "short") {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  if (style === "relative") {
    const diff = Date.now() - date.getTime();
    const minutes = Math.round(diff / 60000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.round(hours / 24);
    if (days < 30) return `${days}d ago`;
  }

  if (style === "long") {
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function percentOff(price: number, comparePrice?: number | null) {
  if (!comparePrice || comparePrice <= price) return 0;
  return Math.round(((comparePrice - price) / comparePrice) * 100);
}

export function discountLabel(price: number, comparePrice?: number | null) {
  const off = percentOff(price, comparePrice);
  return off > 0 ? `-${off}%` : null;
}

export function initials(first?: string | null, last?: string | null) {
  return `${(first ?? "").charAt(0)}${(last ?? "").charAt(0)}`.toUpperCase() || "MD";
}

export function truncate(text: string, length = 120) {
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
}

export function randomId(prefix = "") {
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase();
  return prefix ? `${prefix}${id}` : id;
}

export function orderReference() {
  const now = new Date();
  const y = String(now.getFullYear()).slice(2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `MD-${y}${m}${d}-${rand}`;
}

export const GHANA_REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Western",
  "Western North",
  "Central",
  "Eastern",
  "Volta",
  "Oti",
  "Northern",
  "Savannah",
  "North East",
  "Upper East",
  "Upper West",
  "Bono",
  "Bono East",
  "Ahafo",
];

export const PAYMENT_CHANNELS = [
  {
    id: "mtn-momo",
    label: "MTN Mobile Money",
    hint: "Pay with your MTN MoMo wallet",
    badge: "MoMo",
    color: "#FFCC00",
    providerChannel: "mobile-money",
  },
  {
    id: "telecel-cash",
    label: "Telecel Cash",
    hint: "Pay with your Telecel wallet",
    badge: "Telecel",
    color: "#E60000",
    providerChannel: "mobile-money",
  },
  {
    id: "at-money",
    label: "AT Money",
    hint: "Pay with your AT Money wallet",
    badge: "AT",
    color: "#0057B8",
    providerChannel: "mobile-money",
  },
  {
    id: "card",
    label: "Debit / Credit Card",
    hint: "Visa, Mastercard — secured by Hubtel",
    badge: "Card",
    color: "#1A1F71",
    providerChannel: "card",
  },
  {
    id: "cash-on-delivery",
    label: "Cash on Delivery",
    hint: "Pay the rider when your order arrives",
    badge: "COD",
    color: "#16A46B",
    providerChannel: "cash",
  },
] as const;

export function paymentChannelMeta(id: string) {
  return PAYMENT_CHANNELS.find((channel) => channel.id === id) ?? PAYMENT_CHANNELS[0];
}

export function statusTone(status: string) {
  const map: Record<string, string> = {
    PENDING_PAYMENT: "bg-amber-50 text-amber-700 border-amber-200",
    PAID: "bg-mint-50 text-mint-700 border-mint-200",
    PROCESSING: "bg-sky-50 text-sky-700 border-sky-200",
    PACKED: "bg-indigo-50 text-indigo-700 border-indigo-200",
    AWAITING_PICKUP: "bg-violet-50 text-violet-700 border-violet-200",
    DISPATCHED: "bg-blue-50 text-blue-700 border-blue-200",
    IN_TRANSIT: "bg-cyan-50 text-cyan-700 border-cyan-200",
    DELIVERED: "bg-mint-50 text-mint-700 border-mint-200",
    CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
    REFUNDED: "bg-ink-100 text-ink-600 border-ink-200",
    FAILED: "bg-rose-50 text-rose-700 border-rose-200",
    UNPAID: "bg-ink-100 text-ink-600 border-ink-200",
    PENDING: "bg-amber-50 text-amber-700 border-amber-200",
    SUCCESS: "bg-mint-50 text-mint-700 border-mint-200",
    ACTIVE: "bg-mint-50 text-mint-700 border-mint-200",
    DRAFT: "bg-ink-100 text-ink-600 border-ink-200",
    ARCHIVED: "bg-ink-100 text-ink-500 border-ink-200",
    APPROVED: "bg-mint-50 text-mint-700 border-mint-200",
    REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
    ASSIGNED: "bg-sky-50 text-sky-700 border-sky-200",
    PICKED_UP: "bg-violet-50 text-violet-700 border-violet-200",
  };
  return map[status] ?? "bg-ink-100 text-ink-600 border-ink-200";
}

export function statusLabel(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/** Safe JSON parse that never throws. */
export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
