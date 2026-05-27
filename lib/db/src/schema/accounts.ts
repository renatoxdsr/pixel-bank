import { pgTable, serial, integer, text, real, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const accountsTable = pgTable("accounts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["current", "savings", "isa"] }).notNull(),
  accountNumber: varchar("account_number", { length: 20 }).notNull().unique(),
  sortCode: varchar("sort_code", { length: 10 }).notNull(),
  balance: real("balance").notNull().default(0),
  currency: varchar("currency", { length: 3 }).notNull().default("GBP"),
  status: text("status", { enum: ["active", "frozen", "closed"] }).notNull().default("active"),
  interestRate: real("interest_rate"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const transactionsTable = pgTable("transactions", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").notNull().references(() => accountsTable.id, { onDelete: "cascade" }),
  amount: real("amount").notNull(),
  type: text("type", { enum: ["debit", "credit"] }).notNull(),
  description: text("description").notNull(),
  category: text("category"),
  status: text("status", { enum: ["completed", "pending", "failed"] }).notNull().default("completed"),
  reference: text("reference"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAccountSchema = createInsertSchema(accountsTable).omit({ id: true, createdAt: true });
export type InsertAccount = z.infer<typeof insertAccountSchema>;
export type Account = typeof accountsTable.$inferSelect;

export const insertTransactionSchema = createInsertSchema(transactionsTable).omit({ id: true, createdAt: true });
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactionsTable.$inferSelect;
