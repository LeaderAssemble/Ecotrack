import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword, normalizeEmail, publicUser } from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  const { fullName, email, password, preferredLanguage } =
    body as Record<string, unknown>;

  if (typeof fullName !== "string" || fullName.trim().length < 2)
    return NextResponse.json({ error: "errName" }, { status: 400 });
  if (typeof email !== "string" || !EMAIL_RE.test(email.trim()))
    return NextResponse.json({ error: "errEmail" }, { status: 400 });
  if (typeof password !== "string" || password.length < 6)
    return NextResponse.json({ error: "errPassword" }, { status: 400 });

  const normalizedEmail = normalizeEmail(email);

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);
  if (existing.length)
    return NextResponse.json({ error: "errExists" }, { status: 409 });

  let user: typeof users.$inferSelect;
  try {
    [user] = await db
      .insert(users)
      .values({
        fullName: fullName.trim(),
        email: normalizedEmail,
        passwordHash: hashPassword(password),
        preferredLanguage: preferredLanguage === "hi" ? "hi" : "en",
      })
      .returning();
  } catch (error) {
    if (String(error).toLowerCase().includes("unique")) {
      return NextResponse.json({ error: "errExists" }, { status: 409 });
    }
    throw error;
  }

  const setCookie = await createSession(user.id);
  const res = NextResponse.json({ user: publicUser(user) }, { status: 201 });
  res.headers.append("Set-Cookie", setCookie);
  return res;
}
