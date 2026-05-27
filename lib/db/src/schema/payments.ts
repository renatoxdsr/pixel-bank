import { pgTable, serial, integer, text, real, date, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { accountsTable } from "./accounts";

export const paymentRemindersTable = pgTable("payment_reminders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  amount: real("amount").notNull(),
  dueDate: date("due_date").notNull(),
  frequency: text("frequency", { enum: ["once", "weekly", "monthly", "quarterly", "annually"] }).notNull(),
  isAutoPayment: boolean("is_auto_payment").notNull().default(false),
  fromAccountId: integer("from_account_id").references(() => accountsTable.id),
  status: text("status", { enum: ["active", "paused", "completed"] }).notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPaymentReminderSchema = createInsertSchema(paymentRemindersTable).omit({ id: true, createdAt: true });
export type InsertPaymentReminder = z.infer<typeof insertPaymentReminderSchema>;
export type PaymentReminder = typeof paymentRemindersTable.$inferSelect;
