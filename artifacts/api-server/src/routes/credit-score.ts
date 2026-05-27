import { Router, type IRouter } from "express";
import { db, creditScoresTable, accountsTable, transactionsTable, creditCardsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import { GetCreditScoreResponse } from "@workspace/api-zod";

const router: IRouter = Router();

function getBand(score: number): "excellent" | "good" | "fair" | "poor" | "very_poor" {
  if (score >= 881) return "excellent";
  if (score >= 721) return "good";
  if (score >= 561) return "fair";
  if (score >= 281) return "poor";
  return "very_poor";
}

function getFactorStatus(pct: number): "good" | "fair" | "poor" {
  if (pct >= 0.7) return "good";
  if (pct >= 0.4) return "fair";
  return "poor";
}

router.get("/credit-score", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  let [record] = await db.select()
    .from(creditScoresTable)
    .where(eq(creditScoresTable.userId, req.userId!));

  if (!record) {
    const [inserted] = await db.insert(creditScoresTable).values({
      userId: req.userId!,
      score: 650,
      band: "fair",
      lastUpdated: new Date(),
    }).returning();
    record = inserted;
  }

  const accounts = await db.select()
    .from(accountsTable)
    .where(eq(accountsTable.userId, req.userId!));

  const cards = await db.select()
    .from(creditCardsTable)
    .where(eq(creditCardsTable.userId, req.userId!));

  const accountAge = accounts.length > 0
    ? Math.floor((Date.now() - accounts[0].createdAt.getTime()) / (1000 * 60 * 60 * 24 * 30))
    : 0;

  const utilizationPct = cards.length > 0
    ? cards.reduce((s, c) => s + c.currentBalance, 0) / cards.reduce((s, c) => s + c.creditLimit, 1)
    : 0;

  const factors = [
    {
      factor: "Payment History",
      score: Math.round(record.score * 0.35),
      maxScore: Math.round(999 * 0.35),
      status: getFactorStatus(record.score / 999),
      tip: record.score >= 700
        ? "You have a strong payment history. Keep up the good work."
        : "Make all payments on time to improve this factor significantly.",
    },
    {
      factor: "Credit Utilisation",
      score: Math.round(record.score * 0.30 * (1 - Math.min(utilizationPct, 1))),
      maxScore: Math.round(999 * 0.30),
      status: utilizationPct < 0.3 ? "good" : utilizationPct < 0.6 ? "fair" : "poor",
      tip: utilizationPct < 0.3
        ? "Your credit utilisation is healthy (below 30%)."
        : "Try to keep your credit utilisation below 30% of your total limit.",
    },
    {
      factor: "Account Age",
      score: Math.min(accountAge * 5, Math.round(999 * 0.15)),
      maxScore: Math.round(999 * 0.15),
      status: accountAge > 24 ? "good" : accountAge > 12 ? "fair" : "poor",
      tip: accountAge > 24
        ? "Your accounts have a good age history."
        : "Keep your accounts open longer to improve this factor.",
    },
    {
      factor: "Credit Mix",
      score: accounts.length >= 2 && cards.length >= 1 ? Math.round(999 * 0.10) : Math.round(999 * 0.05),
      maxScore: Math.round(999 * 0.10),
      status: accounts.length >= 2 && cards.length >= 1 ? "good" : "fair",
      tip: "Having a mix of current accounts, savings, and credit cards shows responsible financial management.",
    },
    {
      factor: "New Credit Applications",
      score: Math.round(999 * 0.10 * 0.8),
      maxScore: Math.round(999 * 0.10),
      status: "fair" as const,
      tip: "Avoid making too many credit applications in a short period as each leaves a mark on your file.",
    },
  ];

  const now = new Date();
  const history = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const variance = Math.round((Math.random() - 0.5) * 20);
    return {
      month: d.toLocaleString("default", { month: "short", year: "2-digit" }),
      score: Math.max(300, Math.min(999, record.score - 30 + (i * 6) + variance)),
    };
  });

  res.json(GetCreditScoreResponse.parse({
    score: record.score,
    band: record.band,
    lastUpdated: record.lastUpdated,
    factors,
    history,
  }));
});

export default router;
