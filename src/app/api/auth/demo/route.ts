import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { activities, users } from "@/db/schema";
import { createSession, hashPassword, publicUser } from "@/lib/auth";
import { generateDemoActivities } from "@/lib/demo-seed";

const DEMO_EMAIL = "demo@ecotrack.app";

/** Clearly-labelled demo account with generated sample data. Idempotent. */
export async function POST() {
  let [user] = await db.select().from(users).where(eq(users.email, DEMO_EMAIL)).limit(1);

  if (!user) {
    [user] = await db
      .insert(users)
      .values({
        fullName: "Demo User",
        email: DEMO_EMAIL,
        passwordHash: hashPassword("demo-not-for-login"),
        preferredLanguage: "en",
        isDemo: 1,
      })
      .returning();

    const seed = generateDemoActivities();
    await db.insert(activities).values(
      seed.map((s) => ({
        userId: user.id,
        date: s.date,
        category: s.category,
        activityType: s.activityType,
        quantity: s.quantity,
        unit: s.unit,
        emissionFactor: s.emissionFactor,
        emissionsKg: s.emissionsKg,
        calculationMethod: s.calculationMethod,
        factorSource: s.factorSource,
        notes: s.notes,
      }))
    );
  }

  const setCookie = await createSession(user.id);
  const res = NextResponse.json({ user: publicUser(user) });
  res.headers.append("Set-Cookie", setCookie);
  return res;
}

/**
 * Navigation fallback for the demo login: a plain link that sets the session
 * cookie and redirects to the dashboard. Used when fetch-based login is
 * blocked (strict iframe / extension environments).
 */
export async function GET() {
  const r = await POST();
  const setCookie = r.headers.get("set-cookie");
  // relative Location so the browser resolves it against the public origin
  const res = new NextResponse(null, { status: 303 });
  res.headers.set("Location", "/dashboard");
  if (setCookie) res.headers.append("Set-Cookie", setCookie);
  return res;
}
