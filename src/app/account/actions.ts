"use server";

import { revalidatePath } from "next/cache";
import { execute, query, queryOne } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { addressSchema } from "@/lib/validation";
import { z } from "zod";

export interface ActionState {
  success?: string;
  error?: string;
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in again." };

  const parsed = z
    .object({
      firstName: z.string().trim().min(2, "Enter your first name"),
      lastName: z.string().trim().min(2, "Enter your last name"),
      phone: z.string().trim().max(20).optional(),
    })
    .safeParse({
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      phone: formData.get("phone") || undefined,
    });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check your details" };

  execute("UPDATE users SET first_name = ?, last_name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?", [
    parsed.data.firstName,
    parsed.data.lastName,
    parsed.data.phone ?? null,
    user.id,
  ]);

  revalidatePath("/account");
  revalidatePath("/account/profile");
  return { success: "Profile updated" };
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in again." };

  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (next.length < 8) return { error: "New password must be at least 8 characters" };
  if (next !== confirm) return { error: "New passwords do not match" };

  const row = queryOne<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", [user.id]);
  if (!row || !(await verifyPassword(current, row.password_hash))) {
    return { error: "Your current password is incorrect" };
  }

  execute("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?", [
    await hashPassword(next),
    user.id,
  ]);
  return { success: "Password changed successfully" };
}

export async function saveAddressAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in again." };

  const parsed = addressSchema.safeParse({
    recipient_name: formData.get("recipient_name"),
    phone: formData.get("phone"),
    line1: formData.get("line1"),
    line2: formData.get("line2") || null,
    area: formData.get("area") || null,
    city: formData.get("city"),
    region: formData.get("region"),
    landmark: formData.get("landmark") || null,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the address" };

  const id = formData.get("id");
  const label = String(formData.get("label") ?? "Home");
  const makeDefault = formData.get("is_default") === "on";

  if (makeDefault) {
    execute("UPDATE addresses SET is_default = 0 WHERE user_id = ?", [user.id]);
  }

  const existing = query<{ count: number }>("SELECT COUNT(*) as count FROM addresses WHERE user_id = ?", [user.id]);
  const isFirst = (existing[0]?.count ?? 0) === 0;

  if (id) {
    execute(
      `UPDATE addresses SET label = ?, recipient_name = ?, phone = ?, line1 = ?, line2 = ?, area = ?, city = ?,
        region = ?, landmark = ?, is_default = ? WHERE id = ? AND user_id = ?`,
      [
        label,
        parsed.data.recipient_name,
        parsed.data.phone,
        parsed.data.line1,
        parsed.data.line2 ?? null,
        parsed.data.area ?? null,
        parsed.data.city,
        parsed.data.region,
        parsed.data.landmark ?? null,
        makeDefault || isFirst ? 1 : 0,
        Number(id),
        user.id,
      ],
    );
  } else {
    execute(
      `INSERT INTO addresses (user_id, label, recipient_name, phone, line1, line2, area, city, region, landmark, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        label,
        parsed.data.recipient_name,
        parsed.data.phone,
        parsed.data.line1,
        parsed.data.line2 ?? null,
        parsed.data.area ?? null,
        parsed.data.city,
        parsed.data.region,
        parsed.data.landmark ?? null,
        makeDefault || isFirst ? 1 : 0,
      ],
    );
  }

  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return { success: "Address saved" };
}

export async function deleteAddressAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const id = Number(formData.get("id"));
  if (!Number.isFinite(id)) return;
  execute("DELETE FROM addresses WHERE id = ? AND user_id = ?", [id, user.id]);
  revalidatePath("/account/addresses");
}

export async function markNotificationsReadAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  execute("UPDATE notifications SET is_read = 1 WHERE user_id = ?", [user.id]);
  revalidatePath("/account/notifications");
  revalidatePath("/account");
}
