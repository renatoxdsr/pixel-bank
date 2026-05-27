import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const creditScoresTable = pgTable("credit_scores", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }).unique(),
  score: integer("score").notNull().default(650),
  band: text("band", { enum: ["excellent", "good", "fair", "poor", "very_poor"] }).notNull().default("fair"),
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
});

export const insertCreditScoreSchema = createInsertSchema(creditScoresTable).omit({ id: true });
export type InsertCreditScore = z.infer<typeof insertCreditScoreSchema>;
export type CreditScore = typeof creditScoresTable.$inferSelect;
