// Signed session cookie (HS256 JWT). Used by proxy.ts, route handlers and the login action.
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "ttc_session";
export const SESSION_MAX_AGE_S = 60 * 60 * 24 * 90; // 90 days

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32)
    throw new Error("SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(s);
}

export async function createSessionToken(): Promise<string> {
  return new SignJWT({ sub: "owner" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_S}s`)
    .sign(secret());
}

export async function isValidSession(
  token: string | undefined,
): Promise<boolean> {
  if (!token) return false;
  try {
    await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return true;
  } catch {
    return false;
  }
}

/** Defense in depth for route handlers (proxy.ts already guards them). */
export async function unauthorized(request: {
  cookies: { get(name: string): { value: string } | undefined };
}): Promise<Response | null> {
  const ok = await isValidSession(request.cookies.get(SESSION_COOKIE)?.value);
  return ok ? null : Response.json({ error: "Unauthorized" }, { status: 401 });
}
