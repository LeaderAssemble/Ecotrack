import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { currentUser } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

async function owned(idRaw: string, userId: number) {
  const id = Number(idRaw);
  if (!Number.isFinite(id)) return null;
  const [row] = await db
    .select()
    .from(activities)
    .where(and(eq(activities.id, id), eq(activities.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const row = await owned(id, user.id);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ activity: row });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const row = await owned(id, user.id);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const b = await req.json();
  const [updated] = await db
    .update(activities)
    .set({
      date: b.date ?? row.date,
      category: b.category ?? row.category,
      activityType: b.activityType ?? row.activityType,
      quantity:
        typeof b.quantity === "number" && b.quantity >= 0
          ? b.quantity
          : row.quantity,
      unit: b.unit ?? row.unit,
      emissionFactor:
        typeof b.emissionFactor === "number" ? b.emissionFactor : row.emissionFactor,
      emissionsKg:
        typeof b.emissionsKg === "number" && b.emissionsKg >= 0
          ? b.emissionsKg
          : row.emissionsKg,
      calculationMethod: b.calculationMethod ?? row.calculationMethod,
      factorSource: b.factorSource ?? row.factorSource,
      notes: b.notes !== undefined ? String(b.notes ?? "").slice(0, 500) : row.notes,
      updatedAt: new Date(),
    })
    .where(eq(activities.id, row.id))
    .returning();
  return NextResponse.json({ activity: updated });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const row = await owned(id, user.id);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await db.delete(activities).where(eq(activities.id, row.id));
  return NextResponse.json({ ok: true });
}
