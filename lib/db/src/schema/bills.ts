import { pgTable, serial, integer, text, real, json, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const billRequestsTable = pgTable("bill_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  totalAmount: real("total_amount").notNull(),
  splitWith: json("split_with").$type<string[]>().notNull().default([]),
  status: text("status", { enum: ["pending", "completed", "cancelled"] }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertBillRequestSchema = createInsertSchema(billRequestsTable).omit({ id: true, createdAt: true });
export type InsertBillRequest = z.infer<typeof insertBillRequestSchema>;
export type BillRequest = typeof billRequestsTable.$inferSelect;
