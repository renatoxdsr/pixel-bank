import { Router, type IRouter } from "express";
import { db, billRequestsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import {
  ListBillRequestsResponse,
  CreateBillRequestBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/bill-requests", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const bills = await db.select()
    .from(billRequestsTable)
    .where(eq(billRequestsTable.userId, req.userId!))
    .orderBy(billRequestsTable.createdAt);

  res.json(ListBillRequestsResponse.parse(
    bills.map(b => ({
      ...b,
      splitWith: (b.splitWith as string[]) ?? [],
      amountPerPerson: b.totalAmount / (((b.splitWith as string[])?.length ?? 0) + 1),
    }))
  ));
});

router.post("/bill-requests", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const parsed = CreateBillRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [bill] = await db.insert(billRequestsTable).values({
    userId: req.userId!,
    title: parsed.data.title,
    totalAmount: parsed.data.totalAmount,
    splitWith: parsed.data.splitWith,
    status: "pending",
  }).returning();

  res.status(201).json({
    ...bill,
    splitWith: (bill.splitWith as string[]) ?? [],
    amountPerPerson: bill.totalAmount / ((parsed.data.splitWith.length ?? 0) + 1),
  });
});

export default router;
