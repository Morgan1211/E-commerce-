import { execute, queryOne } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { setSessionCookie } from "@/lib/auth/session";
import { fail, handleError, ok, rateLimit, clientIp } from "@/lib/api";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = registerSchema.parse(body);

    const limit = rateLimit(`register:${clientIp(request)}`, 6, 60_000);
    if (!limit.allowed) return fail("Too many attempts. Please try again shortly.", 429);

    const existing = queryOne<{ id: number }>("SELECT id FROM users WHERE email = ?", [data.email]);
    if (existing) return fail("An account with this email already exists. Try signing in.", 409);

    const hash = await hashPassword(data.password);
    const result = execute(
      `INSERT INTO users (email, password_hash, first_name, last_name, phone, role, status, email_verified)
       VALUES (?, ?, ?, ?, ?, 'CUSTOMER', 'ACTIVE', 0)`,
      [data.email, hash, data.firstName, data.lastName, data.phone || null],
    );

    await setSessionCookie({
      id: result.lastInsertRowid,
      email: data.email,
      role: "CUSTOMER",
      first_name: data.firstName,
      last_name: data.lastName,
    });

    execute("INSERT INTO notifications (user_id, title, body, type, link) VALUES (?, ?, ?, 'INFO', ?)", [
      result.lastInsertRowid,
      "Welcome to Morgan Deals 🎉",
      "Your account is ready. Use code MORGAN10 for 10% off your first order.",
      "/products",
    ]);

    return ok({ ok: true, redirect: "/account", user: { email: data.email, firstName: data.firstName } }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
