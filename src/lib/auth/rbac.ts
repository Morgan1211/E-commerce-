import type { Role } from "@/lib/types";

const RANK: Record<Role, number> = {
  CUSTOMER: 1,
  STAFF: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
};

export function hasRole(role: Role | undefined | null, minimum: Role) {
  if (!role) return false;
  return RANK[role] >= RANK[minimum];
}

export function isAdmin(role?: Role | null) {
  return hasRole(role, "STAFF");
}

export function isSuperAdmin(role?: Role | null) {
  return role === "SUPER_ADMIN";
}

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: "Customer",
  STAFF: "Staff",
  ADMIN: "Administrator",
  SUPER_ADMIN: "Super Admin",
};

/** Permission matrix used by both the UI and the API layer. */
export const PERMISSIONS = {
  "products:read": ["STAFF", "ADMIN", "SUPER_ADMIN"],
  "products:write": ["ADMIN", "SUPER_ADMIN"],
  "orders:read": ["STAFF", "ADMIN", "SUPER_ADMIN"],
  "orders:write": ["STAFF", "ADMIN", "SUPER_ADMIN"],
  "customers:read": ["STAFF", "ADMIN", "SUPER_ADMIN"],
  "reviews:moderate": ["STAFF", "ADMIN", "SUPER_ADMIN"],
  "coupons:write": ["ADMIN", "SUPER_ADMIN"],
  "settings:read": ["ADMIN", "SUPER_ADMIN"],
  "settings:write": ["SUPER_ADMIN"],
  "integrations:write": ["SUPER_ADMIN"],
  "users:manage": ["SUPER_ADMIN"],
  "analytics:read": ["STAFF", "ADMIN", "SUPER_ADMIN"],
  "audit:read": ["SUPER_ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | undefined | null, permission: Permission) {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}
