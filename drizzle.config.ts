import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.production.local" });
config();

const databaseUrl =
  process.env.DATABASE_URL ??
  process.env.POSTGRES_URL_NON_POOLING ??
  process.env.POSTGRES_URL;
if (!databaseUrl) {
  throw new Error(
    "Set DATABASE_URL or POSTGRES_URL to run Drizzle Kit."
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: databaseUrl,
  },
});
