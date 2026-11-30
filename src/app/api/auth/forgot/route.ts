import { randomBytes, createHash } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { passwordResetTokens, users } from "@/db/schema";
import {
  assertPasswordResetEmailConfigured,
  sendPasswordResetEmail,
} from "@/lib/password-reset-email";
import {
  isPasswordResetCooldownActive,
} from "@/lib/password-reset-rate-limit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN_TTL_MS = 60 * 60 * 1000;

export async function POST(request: NextRequest) {
  let email: unknown;
  try {
    ({ email } = await request.json());
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }

  try {
    assertPasswordResetEmailConfigured();
  } catch (error) {
    console.error("Password-reset email is not configured", error);
    return NextResponse.json({ error: "reset_unavailable" }, { status: 503 });
  }

  if (process.env.NODE_ENV === "production" && !process.env.APP_BASE_URL) {
    console.error("APP_BASE_URL is required for password-reset links in production");
    return NextResponse.json({ error: "reset_unavailable" }, { status: 503 });
  }

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()))
    .limit(1);

  if (!user) return NextResponse.json({ ok: true });

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const now = new Date();
  const canSend = await db.transaction(async (tx) => {
    const [lockedUser] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, user.id))
      .for("update");
    if (!lockedUser) return false;

    const [latestRequest] = await tx
      .select({ createdAt: passwordResetTokens.createdAt })
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.userId, user.id))
      .orderBy(desc(passwordResetTokens.createdAt))
      .limit(1);
    if (
      latestRequest &&
      isPasswordResetCooldownActive(latestRequest.createdAt, now)
    ) {
      return false;
    }

    await tx
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.userId, user.id));
    await tx.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash,
      expiresAt: new Date(now.getTime() + TOKEN_TTL_MS),
    });
    return true;
  });
  if (!canSend) return NextResponse.json({ ok: true });

  const baseUrl = process.env.APP_BASE_URL ?? request.nextUrl.origin;
  const resetUrl = new URL("/reset-password", baseUrl);
  resetUrl.searchParams.set("token", token);

  try {
    const previewUrl = await sendPasswordResetEmail(
      email.trim().toLowerCase(),
      resetUrl.toString()
    );
    return NextResponse.json({
      ok: true,
      ...(previewUrl && process.env.NODE_ENV !== "production"
        ? { resetUrl: previewUrl }
        : {}),
    });
  } catch (error) {
    await db
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.tokenHash, tokenHash));
    console.error("Password-reset email delivery failed", error);
    return NextResponse.json({ error: "reset_unavailable" }, { status: 503 });
  }
}
