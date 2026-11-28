import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, publicUser, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, String(email ?? "").toLowerCase()))
    .limit(1);

  if (!user || !verifyPassword(String(password ?? ""), user.passwordHash))
    return NextResponse.json({ error: "errCreds" }, { status: 401 });

  const setCookie = await createSession(user.id);
  const res = NextResponse.json({ user: publicUser(user) });
  res.headers.append("Set-Cookie", setCookie);
  return res;
}
