import { NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { execute, queryOne } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { clientIp, fail, handleError, ok, rateLimit } from "@/lib/api";

const schema = z.object({
  token: z.string().min(16),
  password: z.string().min(8, "Use at least 8 characters"),
});

export async function POST(request: NextRequest) {
  try {
    const ip = clientIp(request);
    if (!rateLimit(`reset:${ip}`, 8, 60_000)) return fail("Too many attempts. Try again shortly.", 429);

    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid request", 422);

    const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
    const row = queryOne<{ id: number; user_id: number }>(
      `SELECT id, user_id FROM password_resets
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')`,
      [tokenHash],
    );

    if (!row) return fail("This reset link is invalid or has expired.", 400);

    const passwordHash = await hashPassword(parsed.data.password);
    execute("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?", [passwordHash, row.user_id]);
    execute("UPDATE password_resets SET used_at = datetime('now') WHERE id = ?", [row.id]);

    return ok({ message: "Password updated. You can sign in now." });
  } catch (error) {
    return handleError(error);
  }
}
