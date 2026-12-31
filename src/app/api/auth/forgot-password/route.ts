import { NextRequest } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { execute, queryOne } from "@/lib/db";
import { clientIp, fail, handleError, ok, rateLimit } from "@/lib/api";

const schema = z.object({ email: z.string().trim().email() });

export async function POST(request: NextRequest) {
  try {
    const ip = clientIp(request);
    if (!rateLimit(`forgot:${ip}`, 6, 60_000)) return fail("Too many requests. Try again in a minute.", 429);

    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return fail("Enter a valid email address", 422);

    const email = parsed.data.email.toLowerCase();
    const user = queryOne<{ id: number; status: string }>(
      "SELECT id, status FROM users WHERE lower(email) = ?",
      [email],
    );

    // Always answer the same way so the endpoint cannot be used to enumerate accounts.
    if (!user || user.status !== "ACTIVE") {
      return ok({ message: "If that email exists, a reset link is on its way." });
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");

    // Invalidate any previous outstanding tokens for this account.
    execute("UPDATE password_resets SET used_at = datetime('now') WHERE user_id = ? AND used_at IS NULL", [user.id]);
    execute(
      "INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, datetime('now', '+1 hour'))",
      [user.id, tokenHash],
    );

    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    const resetUrl = `${site}/auth/reset-password?token=${token}`;

    // No transactional email provider is wired up in this demo build: the link is
    // returned in the response and printed to the server log instead.
    console.log(`[password-reset] ${email} → ${resetUrl}`);

    return ok({
      message: "If that email exists, a reset link is on its way.",
      // Surfaced only outside production so the flow can be demonstrated end to end.
      resetUrl: process.env.NODE_ENV === "production" ? undefined : resetUrl,
    });
  } catch (error) {
    return handleError(error);
  }
}
