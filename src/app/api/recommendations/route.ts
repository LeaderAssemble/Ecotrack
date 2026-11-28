import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { completedRecommendations } from "@/db/schema";
import { currentUser } from "@/lib/auth";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const rows = await db
    .select()
    .from(completedRecommendations)
    .where(eq(completedRecommendations.userId, user.id));
  return NextResponse.json({ completed: rows });
}

export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { recommendationKey } = await req.json();
  if (!recommendationKey || typeof recommendationKey !== "string")
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

  const existing = await db
    .select()
    .from(completedRecommendations)
    .where(eq(completedRecommendations.userId, user.id));
  if (existing.some((r) => r.recommendationKey === recommendationKey)) {
    return NextResponse.json({ completed: existing });
  }
  await db
    .insert(completedRecommendations)
    .values({ userId: user.id, recommendationKey });
  const rows = await db
    .select()
    .from(completedRecommendations)
    .where(eq(completedRecommendations.userId, user.id));
  return NextResponse.json({ completed: rows }, { status: 201 });
}
