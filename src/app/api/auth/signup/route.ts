import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword, publicUser } from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  const { fullName, email, password, preferredLanguage } = await req.json();

  if (!fullName || String(fullName).trim().length < 2)
    return NextResponse.json({ error: "errName" }, { status: 400 });
  if (!EMAIL_RE.test(String(email ?? "")))
    return NextResponse.json({ error: "errEmail" }, { status: 400 });
  if (!password || String(password).length < 6)
    return NextResponse.json({ error: "errPassword" }, { status: 400 });

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, String(email).toLowerCase()))
    .limit(1);
  if (existing.length)
    return NextResponse.json({ error: "errExists" }, { status: 409 });

  const [user] = await db
    .insert(users)
    .values({
      fullName: String(fullName).trim(),
      email: String(email).toLowerCase(),
      passwordHash: hashPassword(String(password)),
      preferredLanguage: preferredLanguage === "hi" ? "hi" : "en",
    })
    .returning();

  const setCookie = await createSession(user.id);
  const res = NextResponse.json({ user: publicUser(user) }, { status: 201 });
  res.headers.append("Set-Cookie", setCookie);
  return res;
}
