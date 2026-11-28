import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { activities, completedRecommendations, sessions, users } from "@/db/schema";
import { currentUser, destroySession, publicUser } from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json();

  const patch: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
  if (typeof b.fullName === "string" && b.fullName.trim().length >= 2)
    patch.fullName = b.fullName.trim();
  if (b.preferredLanguage === "hi" || b.preferredLanguage === "en")
    patch.preferredLanguage = b.preferredLanguage;
  if (typeof b.monthlyReductionGoalKg === "number" && b.monthlyReductionGoalKg > 0)
    patch.monthlyReductionGoalKg = b.monthlyReductionGoalKg;

  const [updated] = await db
    .update(users)
    .set(patch)
    .where(eq(users.id, user.id))
    .returning();
  return NextResponse.json({ user: publicUser(updated) });
}

/** Permanent account + data deletion (explicitly confirmed client-side). */
export async function DELETE() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await db.delete(activities).where(eq(activities.userId, user.id));
  await db
    .delete(completedRecommendations)
    .where(eq(completedRecommendations.userId, user.id));
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  await db.delete(users).where(eq(users.id, user.id));
  const clearCookie = await destroySession();
  const res = NextResponse.json({ ok: true });
  res.headers.append("Set-Cookie", clearCookie);
  return res;
}
