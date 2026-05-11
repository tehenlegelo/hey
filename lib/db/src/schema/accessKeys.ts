import { pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";

export const accessKeysTable = pgTable("access_keys", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  type: text("type").notNull(), // "temporary" | "master"
  label: text("label"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at"), // null = master (never expires)
  isActive: boolean("is_active").notNull().default(true),
});

export type AccessKey = typeof accessKeysTable.$inferSelect;
