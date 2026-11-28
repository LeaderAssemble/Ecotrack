import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { currentUser } from "@/lib/auth";

/** CSV export — contains ONLY the signed-in user's own records. */
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const rows = await db
    .select()
    .from(activities)
    .where(eq(activities.userId, user.id))
    .orderBy(asc(activities.date));

  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };

  const header =
    "date,category,activity_type,quantity,unit,emission_factor,emissions_kg_co2e,calculation_method,factor_source,notes";
  const lines = rows.map((r) =>
    [
      r.date,
      r.category,
      r.activityType,
      r.quantity,
      r.unit,
      r.emissionFactor,
      r.emissionsKg,
      r.calculationMethod,
      r.factorSource,
      r.notes ?? "",
    ]
      .map(esc)
      .join(",")
  );

  return new NextResponse([header, ...lines].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ecotrack-activities-${user.id}.csv"`,
    },
  });
}
