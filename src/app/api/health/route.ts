import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const provider =
    process.env.DB_PROVIDER ??
    (process.env.NODE_ENV === "production" ? "postgres" : "pglite");
  if (process.env.VERCEL_ENV === "production" && provider === "pglite") {
    return Response.json(
      { ok: false, error: "persistent_database_required" },
      { status: 503 }
    );
  }

  try {
    const { db } = await import("@/db");
    await db.execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Database health check failed", error);
    return Response.json(
      { ok: false, error: "database_unavailable" },
      { status: 503 }
    );
  }
}
