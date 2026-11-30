import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, type User } from "@/db/schema";

export const SESSION_COOKIE = "ecotrack_session";
const SESSION_DAYS = 30;
const IS_PROD = process.env.NODE_ENV === "production";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Salted scrypt hash — passwords are never stored in plain text. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

/**
 * Set-Cookie header value for the session.
 * Production previews can be embedded cross-site, so the session must be
 * available as a partitioned third-party cookie.
 */
function sessionSetCookie(token: string, expiresAt: Date): string {
  const base = `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Expires=${expiresAt.toUTCString()}; Max-Age=${SESSION_DAYS * 86400}`;
  return IS_PROD
    ? `${base}; Secure; SameSite=None; Partitioned`
    : `${base}; SameSite=Lax`;
}

function sessionClearCookie(): string {
  const base = `${SESSION_COOKIE}=; Path=/; HttpOnly; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0`;
  return IS_PROD
    ? `${base}; Secure; SameSite=None; Partitioned`
    : `${base}; SameSite=Lax`;
}

/** Creates the session row; returns the Set-Cookie header value to attach. */
export async function createSession(userId: number): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.insert(sessions).values({ id: token, userId, expiresAt });
  return sessionSetCookie(token, expiresAt);
}

/** Deletes the server-side session; returns the clearing Set-Cookie value. */
export async function destroySession(): Promise<string> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, token));
  return sessionClearCookie();
}

/** Current signed-in user from the session cookie, or null. */
export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({ user: users, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.id, token))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (row.expiresAt < new Date()) {
    await db.delete(sessions).where(eq(sessions.id, token));
    return null;
  }
  return row.user;
}

export function publicUser(u: User) {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    preferredLanguage: u.preferredLanguage,
    monthlyReductionGoalKg: u.monthlyReductionGoalKg,
    units: u.units,
    isDemo: u.isDemo === 1,
    createdAt: u.createdAt,
  };
}
