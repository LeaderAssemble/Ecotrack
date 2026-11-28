import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import {
  byCategory,
  dailySeries,
  dayKey,
  round2,
  streakDays,
} from "@/lib/carbon-engine";

type Period = "day" | "week" | "month" | "year";

const PERIOD_DAYS: Record<Period, number> = {
  day: 1,
  week: 7,
  month: 30,
  year: 365,
};

function startOf(period: Period): Date {
  const now = new Date();
  if (period === "day") {
    now.setHours(0, 0, 0, 0);
    return now;
  }
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (PERIOD_DAYS[period] - 1));
  return d;
}

export async function GET(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const period = (req.nextUrl.searchParams.get("period") ?? "month") as Period;
  const days = PERIOD_DAYS[period] ?? 30;

  const rows = await db
    .select({
      date: activities.date,
      category: activities.category,
      activityType: activities.activityType,
      quantity: activities.quantity,
      unit: activities.unit,
      emissionsKg: activities.emissionsKg,
    })
    .from(activities)
    .where(eq(activities.userId, user.id));

  const fromKey = dayKey(startOf(period));
  const cur = rows.filter((r) => r.date >= fromKey);

  // previous equivalent period
  const prevStart = new Date(startOf(period));
  prevStart.setDate(prevStart.getDate() - days);
  const prevFromKey = dayKey(prevStart);
  const prev = rows.filter((r) => r.date >= prevFromKey && r.date < fromKey);

  const total = round2(cur.reduce((s, r) => s + r.emissionsKg, 0));
  const prevTotal = round2(prev.reduce((s, r) => s + r.emissionsKg, 0));
  const cats = byCategory(cur);

  const highest = cur.slice().sort((a, b) => b.emissionsKg - a.emissionsKg)[0] ?? null;
  const catEntries = Object.entries(cats).filter(([, v]) => v > 0);
  const lowestCategory =
    catEntries.length > 0
      ? catEntries.sort((a, b) => a[1] - b[1])[0][0]
      : null;

  const series = dailySeries(rows, Math.min(days, 92));
  const last30 = dailySeries(rows, 30);
  const avgDaily30 = round2(last30.reduce((s, d) => s + d.kg, 0) / 30);

  // weekly totals for dashboard bars (last 8 weeks)
  const weeks: { label: string; kg: number }[] = [];
  for (let w = 7; w >= 0; w--) {
    const end = new Date();
    end.setDate(end.getDate() - w * 7);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    const s = dayKey(start);
    const e = dayKey(end);
    const kg = round2(
      rows
        .filter((r) => r.date >= s && r.date <= e)
        .reduce((x, r) => x + r.emissionsKg, 0)
    );
    weeks.push({
      label: start.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      kg,
    });
  }

  // current calendar month (for goal budget)
  const monthStart = dayKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const monthTotal = round2(
    rows.filter((r) => r.date >= monthStart).reduce((s, r) => s + r.emissionsKg, 0)
  );
  const todayTotal = round2(
    rows.filter((r) => r.date === dayKey(new Date())).reduce((s, r) => s + r.emissionsKg, 0)
  );

  return NextResponse.json({
    period,
    days: cur.length ? days : days,
    total,
    prevTotal,
    avgDaily: round2(total / days),
    avgDaily30,
    todayTotal,
    monthTotal,
    byCategory: cats,
    series: period === "day" ? dailySeries(rows, 7) : series,
    weeks,
    highest,
    lowestCategory,
    streak: streakDays(rows),
    count: cur.length,
    allCount: rows.length,
    monthlyTarget: user.monthlyReductionGoalKg,
  });
}
