import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, normalizeEmail, publicUser, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "errCreds" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "errCreds" }, { status: 400 });
  }
  const { email, password } = body as Record<string, unknown>;
  if (typeof email !== "string" || typeof password !== "string") {
    return NextResponse.json({ error: "errCreds" }, { status: 400 });
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizeEmail(email)))
    .limit(1);

  if (!user || !verifyPassword(password, user.passwordHash))
    return NextResponse.json({ error: "errCreds" }, { status: 401 });

  const setCookie = await createSession(user.id);
  const res = NextResponse.json({ user: publicUser(user) });
  res.headers.append("Set-Cookie", setCookie);
  return res;
}
