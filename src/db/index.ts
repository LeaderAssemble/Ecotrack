import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePostgres } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const provider =
  process.env.DB_PROVIDER ??
  (process.env.NODE_ENV === "production" ? "postgres" : "pglite");

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __ecoTrackPglite?: PGlite;
  __ecoTrackPgliteMigration?: Promise<void>;
};

async function createDatabase() {
  if (provider === "pglite") {
    const isBuilding = process.env.NEXT_PHASE === "phase-production-build";
    if (process.env.VERCEL_ENV === "production" && !isBuilding) {
      throw new Error(
        "PGlite is not supported for Vercel production data. Configure DB_PROVIDER=postgres and a persistent PostgreSQL URL."
      );
    }
    const dataDirectory =
      isBuilding
        ? undefined
        : process.env.PGLITE_DATA_DIR ??
          (process.env.VERCEL ? "/tmp/ecotrack/database" : undefined) ??
          join(
            process.env.LOCALAPPDATA ?? join(homedir(), ".local", "share"),
            "ecotrack",
            "database"
          );
    if (dataDirectory) {
      await mkdir(dataDirectory, { recursive: true });
    }

    const pglite =
      globalForDb.__ecoTrackPglite ?? new PGlite(dataDirectory);
    globalForDb.__ecoTrackPglite = pglite;

    const embeddedDb = drizzlePglite(pglite, { schema });
    const migrationsFolder = join(process.cwd(), "drizzle");
    if (process.env.NODE_ENV === "production") {
      globalForDb.__ecoTrackPgliteMigration ??= migrate(embeddedDb, {
        migrationsFolder,
      });
      await globalForDb.__ecoTrackPgliteMigration;
    } else {
      await migrate(embeddedDb, { migrationsFolder });
    }
    return embeddedDb;
  }

  if (provider === "postgres") {
    const databaseUrl =
      process.env.DATABASE_URL ??
      process.env.POSTGRES_URL_NON_POOLING ??
      process.env.POSTGRES_URL;
    if (!databaseUrl) {
      throw new Error(
        "Set DATABASE_URL or POSTGRES_URL when DB_PROVIDER=postgres"
      );
    }

    const pool =
      globalForDb.__arenaNextJsPostgresqlPool ??
      new Pool({ connectionString: databaseUrl });
    if (process.env.NODE_ENV !== "production") {
      globalForDb.__arenaNextJsPostgresqlPool = pool;
    }

    return drizzlePostgres(pool, { schema });
  }

  throw new Error(`Unsupported DB_PROVIDER: ${provider}`);
}

export const db = await createDatabase();
