import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte, ilike, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { currentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const q = req.nextUrl.searchParams;
  const filters = [eq(activities.userId, user.id)];
  const from = q.get("from");
  const to = q.get("to");
  const category = q.get("category");
  const search = q.get("q");
  if (from) filters.push(gte(activities.date, from));
  if (to) filters.push(lte(activities.date, to));
  if (category && category !== "all")
    filters.push(eq(activities.category, category));
  if (search)
    filters.push(
      or(
        ilike(activities.activityType, `%${search}%`),
        ilike(activities.notes, `%${search}%`)
      )!
    );

  const page = Math.max(1, Number(q.get("page") ?? 1));
  const limit = Math.min(50, Math.max(5, Number(q.get("limit") ?? 10)));

  const where = and(...filters);
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(activities)
    .where(where);

  const rows = await db
    .select()
    .from(activities)
    .where(where)
    .orderBy(desc(activities.date), desc(activities.createdAt))
    .limit(limit)
    .offset((page - 1) * limit);

  return NextResponse.json({
    activities: rows,
    total: count,
    page,
    pages: Math.max(1, Math.ceil(count / limit)),
  });
}

export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const b = await req.json();
  const {
    date,
    category,
    activityType,
    quantity,
    unit,
    emissionFactor,
    emissionsKg,
    calculationMethod,
    factorSource,
    notes,
  } = b ?? {};

  if (
    !date ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !category ||
    !activityType ||
    typeof quantity !== "number" ||
    !(quantity >= 0) ||
    typeof emissionsKg !== "number" ||
    emissionsKg < 0 ||
    typeof emissionFactor !== "number"
  ) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const [row] = await db
    .insert(activities)
    .values({
      userId: user.id,
      date,
      category,
      activityType,
      quantity,
      unit: unit ?? "",
      emissionFactor,
      emissionsKg,
      calculationMethod: calculationMethod ?? "distance×factor",
      factorSource: factorSource ?? "illustrative",
      notes: notes ? String(notes).slice(0, 500) : null,
    })
    .returning();
  return NextResponse.json({ activity: row }, { status: 201 });
}
