// Edge-safe session helpers (JWT via jose). Contains NO Node-only deps, so it
// is safe to import from middleware (which runs on the Edge runtime).
import { SignJWT, jwtVerify, type JWTPayload } from "jose";

const SECRET = process.env.AUTH_SECRET;
if (!SECRET) {
  throw new Error(
    "Missing AUTH_SECRET environment variable. Copy .env.example to .env and set it."
  );
}
const key = new TextEncoder().encode(SECRET);

export const SESSION_COOKIE = "kaliaget_session";
const MAX_AGE = 60 * 60 * 8; // 8 hours

export interface SessionPayload extends JWTPayload {
  sub: string;
  email: string;
}

export async function createToken(payload: {
  sub: string;
  email: string;
}): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key);
}

export async function verifyToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify<SessionPayload>(token, key);
    return payload;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: MAX_AGE,
};
