import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { activities, users } from "@/db/schema";

/**
 * Anonymous community aggregates — only totals across all accounts.
 * No individual record, id or user attribute ever leaves this endpoint,
 * so it is safe to serve publicly (also powers the landing-page teaser).
 */
export async function GET() {

  const [totals] = await db
    .select({
      activities: sql<number>`count(*)::int`,
      totalKg: sql<number>`coalesce(sum(${activities.emissionsKg}),0)::float`,
      members: sql<number>`(select count(*)::int from ${users})`,
      demoActivities: sql<number>`(select count(*)::int from ${activities} a join ${users} du on du.id = a.user_id where du.is_demo = 1)`,
    })
    .from(activities);

  const catRows = await db
    .select({
      category: activities.category,
      kg: sql<number>`sum(${activities.emissionsKg})::float`,
    })
    .from(activities)
    .groupBy(activities.category);

  // weekly totals for the last 8 weeks (activity count + kg)
  const weekly = await db
    .select({
      week: sql<string>`to_char(date_trunc('week', ${activities.date}::date), 'DD Mon')`,
      kg: sql<number>`sum(${activities.emissionsKg})::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(activities)
    .where(sql`${activities.date}::date >= current_date - interval '56 days'`)
    .groupBy(sql`date_trunc('week', ${activities.date}::date)`)
    .orderBy(sql`date_trunc('week', ${activities.date}::date)`);

  return NextResponse.json({
    ...totals,
    byCategory: Object.fromEntries(catRows.map((c) => [c.category, c.kg])),
    weekly: weekly.map((w) => ({ label: w.week, kg: w.kg, count: w.count })),
  });
}
