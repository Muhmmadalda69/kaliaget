// Node-only auth helpers (bcrypt password hashing). Do NOT import this from
// middleware/edge code — import lib/session.ts there instead.
import bcrypt from "bcryptjs";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export {
  SESSION_COOKIE,
  createToken,
  verifyToken,
  sessionCookieOptions,
  type SessionPayload,
} from "./session";
