import { Router, type IRouter } from "express";
import { db, paymentRemindersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import {
  ListPaymentRemindersResponse,
  CreatePaymentReminderBody,
  UpdatePaymentReminderBody,
  UpdatePaymentReminderParams,
  UpdatePaymentReminderResponse,
  DeletePaymentReminderParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/payment-reminders", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const reminders = await db.select()
    .from(paymentRemindersTable)
    .where(eq(paymentRemindersTable.userId, req.userId!))
    .orderBy(paymentRemindersTable.dueDate);

  res.json(ListPaymentRemindersResponse.parse(reminders));
});

router.post("/payment-reminders", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const parsed = CreatePaymentReminderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [reminder] = await db.insert(paymentRemindersTable).values({
    name: parsed.data.name,
    amount: parsed.data.amount,
    dueDate: String(parsed.data.dueDate),
    frequency: parsed.data.frequency,
    isAutoPayment: parsed.data.isAutoPayment,
    userId: req.userId!,
    fromAccountId: parsed.data.fromAccountId ?? null,
  }).returning();

  res.status(201).json(reminder);
});

router.patch("/payment-reminders/:id", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  const parsed = UpdatePaymentReminderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [reminder] = await db.update(paymentRemindersTable)
    .set(parsed.data)
    .where(and(eq(paymentRemindersTable.id, id), eq(paymentRemindersTable.userId, req.userId!)))
    .returning();

  if (!reminder) {
    res.status(404).json({ error: "Reminder not found" });
    return;
  }

  res.json(UpdatePaymentReminderResponse.parse(reminder));
});

router.delete("/payment-reminders/:id", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  await db.delete(paymentRemindersTable)
    .where(and(eq(paymentRemindersTable.id, id), eq(paymentRemindersTable.userId, req.userId!)));

  res.sendStatus(204);
});

export default router;
