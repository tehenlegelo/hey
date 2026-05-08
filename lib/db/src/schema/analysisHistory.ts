import { pgTable, serial, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const answerOptionSchema = z.object({
  label: z.string(),
  text: z.string(),
  isCorrect: z.boolean(),
});

export type AnswerOption = z.infer<typeof answerOptionSchema>;

export const analysisHistoryTable = pgTable("analysis_history", {
  id: serial("id").primaryKey(),
  answer: text("answer").notNull(),
  explanation: text("explanation").notNull(),
  confidence: text("confidence").notNull(),
  questionText: text("question_text"),
  options: jsonb("options").$type<AnswerOption[]>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAnalysisHistorySchema = createInsertSchema(analysisHistoryTable).omit({ id: true, createdAt: true });
export type InsertAnalysisHistory = z.infer<typeof insertAnalysisHistorySchema>;
export type AnalysisHistory = typeof analysisHistoryTable.$inferSelect;
