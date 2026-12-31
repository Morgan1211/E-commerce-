import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { queryOne } from "@/lib/db";
import type { User } from "@/lib/types";
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE, verifySessionToken } from "./jwt";
import type { Role } from "@/lib/types";
import { hasRole } from "./rbac";

export type SafeUser = Omit<User, "password_hash">;

export async function getCurrentUser(): Promise<SafeUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = queryOne<User>(
    `SELECT id, email, first_name, last_name, phone, role, status, avatar_url, email_verified, created_at, last_login_at
     FROM users WHERE id = ?`,
    [Number(payload.sub)],
  );

  if (!user || user.status !== "ACTIVE") return null;
  return user;
}

export async function requireUser(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  return user;
}

export async function requireAdmin(minimum: Role = "STAFF"): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/admin");
  if (!hasRole(user.role, minimum)) redirect("/admin/forbidden");
  return user;
}

export async function setSessionCookie(user: { id: number; email: string; role: Role; first_name: string; last_name: string }) {
  const token = await createSessionToken({
    sub: String(user.id),
    email: user.email,
    role: user.role,
    name: `${user.first_name} ${user.last_name}`,
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Secure only when we are actually served over HTTPS. Deploying by bare IP
    // (http://203.0.113.10) is a supported staging mode before DNS exists; a
    // Secure cookie there would be dropped by the browser and every login would
    // silently fail.
    //
    // COOKIE_SECURE is a plain (non NEXT_PUBLIC_) variable so it is read at
    // runtime — flipping http→https does not need a rebuild. Without it we fall
    // back to the build-time site URL, which only covers the HTTPS case.
    secure: (() => {
      const explicit = process.env.COOKIE_SECURE;
      if (explicit === "true") return true;
      if (explicit === "false") return false;
      return (
        process.env.NODE_ENV === "production" &&
        (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https")
      );
    })(),
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
