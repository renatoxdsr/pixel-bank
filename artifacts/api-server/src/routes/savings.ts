import { Router, type IRouter } from "express";
import { db, savingsGoalsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import {
  ListSavingsGoalsResponse,
  CreateSavingsGoalBody,
  UpdateSavingsGoalBody,
  UpdateSavingsGoalParams,
  UpdateSavingsGoalResponse,
  DeleteSavingsGoalParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/savings-goals", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const goals = await db.select()
    .from(savingsGoalsTable)
    .where(eq(savingsGoalsTable.userId, req.userId!))
    .orderBy(savingsGoalsTable.createdAt);

  res.json(ListSavingsGoalsResponse.parse(goals));
});

router.post("/savings-goals", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const parsed = CreateSavingsGoalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [goal] = await db.insert(savingsGoalsTable).values({
    ...parsed.data,
    userId: req.userId!,
    deadline: parsed.data.deadline ?? null,
    emoji: parsed.data.emoji ?? null,
    currentAmount: parsed.data.currentAmount ?? 0,
  }).returning();

  res.status(201).json(goal);
});

router.patch("/savings-goals/:id", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const parsed = UpdateSavingsGoalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [goal] = await db.update(savingsGoalsTable)
    .set(parsed.data)
    .where(and(eq(savingsGoalsTable.id, id), eq(savingsGoalsTable.userId, req.userId!)))
    .returning();

  if (!goal) {
    res.status(404).json({ error: "Goal not found" });
    return;
  }

  res.json(UpdateSavingsGoalResponse.parse(goal));
});

router.delete("/savings-goals/:id", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  await db.delete(savingsGoalsTable)
    .where(and(eq(savingsGoalsTable.id, id), eq(savingsGoalsTable.userId, req.userId!)));

  res.sendStatus(204);
});

export default router;
