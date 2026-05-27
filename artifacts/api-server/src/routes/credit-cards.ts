import { Router, type IRouter } from "express";
import { db, creditCardsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import {
  ListCreditCardsResponse,
  RequestCreditCardBody,
  UpdateSpendingLimitBody,
  UpdateSpendingLimitParams,
  UpdateSpendingLimitResponse,
} from "@workspace/api-zod";

function generateCardNumber(): string {
  const num = Array.from({ length: 16 }, () => Math.floor(Math.random() * 10)).join("");
  return `${num.slice(0, 4)} ${num.slice(4, 8)} ${num.slice(8, 12)} ${num.slice(12)}`;
}

const router: IRouter = Router();

router.get("/credit-cards", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const cards = await db.select()
    .from(creditCardsTable)
    .where(eq(creditCardsTable.userId, req.userId!))
    .orderBy(creditCardsTable.createdAt);

  res.json(ListCreditCardsResponse.parse(cards));
});

router.post("/credit-cards/request", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const parsed = RequestCreditCardBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db.select({ firstName: usersTable.firstName, lastName: usersTable.lastName })
    .from(usersTable)
    .where(eq(usersTable.id, req.userId!));

  const now = new Date();
  const expiryMonth = now.getMonth() + 1;
  const expiryYear = now.getFullYear() + 3;

  const [card] = await db.insert(creditCardsTable).values({
    userId: req.userId!,
    cardNumber: generateCardNumber(),
    cardHolder: `${user.firstName} ${user.lastName}`.toUpperCase(),
    expiryMonth,
    expiryYear,
    cardType: parsed.data.cardType,
    creditLimit: parsed.data.requestedLimit,
    currentBalance: 0,
    availableCredit: parsed.data.requestedLimit,
    spendingLimit: null,
    status: "pending",
  }).returning();

  res.status(201).json(card);
});

router.patch("/credit-cards/:id/spending-limit", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  const parsed = UpdateSpendingLimitBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [card] = await db.update(creditCardsTable)
    .set({ spendingLimit: parsed.data.spendingLimit })
    .where(and(eq(creditCardsTable.id, id), eq(creditCardsTable.userId, req.userId!)))
    .returning();

  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }

  res.json(UpdateSpendingLimitResponse.parse(card));
});

export default router;
