import { queryOne, execute } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { setSessionCookie } from "@/lib/auth/session";
import { fail, handleError, ok, rateLimit, clientIp } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import type { Role } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    const limit = rateLimit(`login:${clientIp(request)}:${email}`, 8, 60_000);
    if (!limit.allowed) return fail("Too many attempts. Please wait a minute and try again.", 429);

    const user = queryOne<{
      id: number;
      email: string;
      password_hash: string;
      first_name: string;
      last_name: string;
      role: Role;
      status: string;
    }>("SELECT * FROM users WHERE email = ?", [email]);

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return fail("Incorrect email or password.", 401);
    }
    if (user.status !== "ACTIVE") {
      return fail("This account has been suspended. Contact support.", 403);
    }

    await setSessionCookie({
      id: user.id,
      email: user.email,
      role: user.role,
      first_name: user.first_name,
      last_name: user.last_name,
    });
    execute("UPDATE users SET last_login_at = datetime('now') WHERE id = ?", [user.id]);

    return ok({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
      },
      redirect: ["STAFF", "ADMIN", "SUPER_ADMIN"].includes(user.role) ? "/admin" : "/account",
    });
  } catch (error) {
    return handleError(error);
  }
}
