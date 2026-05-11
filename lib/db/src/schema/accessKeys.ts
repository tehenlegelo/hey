import { pgTable, serial, text, timestamp, boolean, integer } from "drizzle-orm/pg-core";

export const accessKeysTable = pgTable("access_keys", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  type: text("type").notNull(), // "temporary" | "master"
  label: text("label"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at"), // null = master (never expires)
  isActive: boolean("is_active").notNull().default(true),
  usageCount: integer("usage_count").notNull().default(0),
  lastUsedAt: timestamp("last_used_at"),
});

export type AccessKey = typeof accessKeysTable.$inferSelect;
