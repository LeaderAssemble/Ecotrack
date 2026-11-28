import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";

export async function POST() {
  const clearCookie = await destroySession();
  const res = NextResponse.json({ ok: true });
  res.headers.append("Set-Cookie", clearCookie);
  return res;
}
