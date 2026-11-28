import {
  pgTable,
  serial,
  text,
  real,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  preferredLanguage: text("preferred_language").notNull().default("en"),
  monthlyReductionGoalKg: real("monthly_reduction_goal_kg").notNull().default(120),
  units: text("units").notNull().default("metric"),
  isDemo: integer("is_demo").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // random token
    userId: integer("user_id").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)]
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
  },
  (t) => [
    index("password_reset_tokens_user_idx").on(t.userId),
    index("password_reset_tokens_expiry_idx").on(t.expiresAt),
  ]
);

export const activities = pgTable(
  "activities",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    date: text("date").notNull(), // ISO yyyy-mm-dd
    category: text("category").notNull(), // transport | electricity | food | shopping
    activityType: text("activity_type").notNull(),
    quantity: real("quantity").notNull(),
    unit: text("unit").notNull(),
    emissionFactor: real("emission_factor").notNull(),
    emissionsKg: real("emissions_kg").notNull(),
    calculationMethod: text("calculation_method").notNull(),
    factorSource: text("factor_source").notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("activities_user_date_idx").on(t.userId, t.date)]
);

export const completedRecommendations = pgTable(
  "completed_recommendations",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    recommendationKey: text("recommendation_key").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("recs_user_idx").on(t.userId)]
);

export type User = typeof users.$inferSelect;
export type Activity = typeof activities.$inferSelect;
