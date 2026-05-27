import { pgTable, serial, integer, text, real, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const creditCardsTable = pgTable("credit_cards", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  cardNumber: varchar("card_number", { length: 20 }).notNull(),
  cardHolder: text("card_holder").notNull(),
  expiryMonth: integer("expiry_month").notNull(),
  expiryYear: integer("expiry_year").notNull(),
  cardType: text("card_type", { enum: ["visa", "mastercard"] }).notNull(),
  creditLimit: real("credit_limit").notNull(),
  currentBalance: real("current_balance").notNull().default(0),
  availableCredit: real("available_credit").notNull(),
  spendingLimit: real("spending_limit"),
  status: text("status", { enum: ["active", "pending", "frozen", "cancelled"] }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCreditCardSchema = createInsertSchema(creditCardsTable).omit({ id: true, createdAt: true });
export type InsertCreditCard = z.infer<typeof insertCreditCardSchema>;
export type CreditCard = typeof creditCardsTable.$inferSelect;
