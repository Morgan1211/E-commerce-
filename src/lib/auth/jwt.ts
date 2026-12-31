import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@/lib/types";

const SESSION_COOKIE = "md_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function getSecret() {
  const secret = process.env.APP_SECRET ?? "morgan-deals-development-secret-change-in-production-2026";
  if (secret.length < 32) {
    throw new Error("APP_SECRET must be at least 32 characters long.");
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  sub: string;
  email: string;
  role: Role;
  name: string;
}

export async function createSessionToken(payload: SessionPayload) {
  return new SignJWT({ email: payload.email, role: payload.role, name: payload.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setIssuer("morgan-deals")
    .setAudience("morgan-deals-web")
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      issuer: "morgan-deals",
      audience: "morgan-deals-web",
    });
    if (!payload.sub) return null;
    return {
      sub: payload.sub,
      email: String(payload.email ?? ""),
      role: (payload.role as Role) ?? "CUSTOMER",
      name: String(payload.name ?? ""),
    };
  } catch {
    return null;
  }
}

export { SESSION_COOKIE, SESSION_MAX_AGE };
