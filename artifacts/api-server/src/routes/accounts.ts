import { Router, type IRouter } from "express";
import { db, accountsTable, transactionsTable, usersTable } from "@workspace/db";
import { eq, desc, and, gte, sum } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import {
  ListAccountsResponse,
  GetAccountResponse,
  GetAccountParams,
  ListAccountTransactionsResponse,
  ListAccountTransactionsParams,
  GetStatementUrlResponse,
  GetStatementUrlParams,
  GetDashboardSummaryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/accounts", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const accounts = await db.select()
    .from(accountsTable)
    .where(eq(accountsTable.userId, req.userId!))
    .orderBy(accountsTable.createdAt);

  res.json(ListAccountsResponse.parse(accounts));
});

router.get("/accounts/:id", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid account id" });
    return;
  }

  const [account] = await db.select()
    .from(accountsTable)
    .where(and(eq(accountsTable.id, id), eq(accountsTable.userId, req.userId!)));

  if (!account) {
    res.status(404).json({ error: "Account not found" });
    return;
  }

  res.json(GetAccountResponse.parse(account));
});

router.get("/accounts/:id/transactions", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid account id" });
    return;
  }

  const [account] = await db.select({ id: accountsTable.id })
    .from(accountsTable)
    .where(and(eq(accountsTable.id, id), eq(accountsTable.userId, req.userId!)));

  if (!account) {
    res.status(404).json({ error: "Account not found" });
    return;
  }

  const transactions = await db.select()
    .from(transactionsTable)
    .where(eq(transactionsTable.accountId, id))
    .orderBy(desc(transactionsTable.createdAt))
    .limit(100);

  res.json(ListAccountTransactionsResponse.parse(transactions));
});

router.get("/accounts/:id/statement-url", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  const [account] = await db.select({ id: accountsTable.id })
    .from(accountsTable)
    .where(and(eq(accountsTable.id, id), eq(accountsTable.userId, req.userId!)));

  if (!account) {
    res.status(404).json({ error: "Account not found" });
    return;
  }

  res.json(GetStatementUrlResponse.parse({
    url: `/api/accounts/${id}/statement/download`,
  }));
});

router.get("/dashboard/summary", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const accounts = await db.select()
    .from(accountsTable)
    .where(eq(accountsTable.userId, req.userId!));

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const accountIds = accounts.map(a => a.id);
  let monthlyIncome = 0;
  let monthlySpending = 0;
  let pendingCount = 0;
  let recentTransactions: typeof transactionsTable.$inferSelect[] = [];

  if (accountIds.length > 0) {
    const allTxns = await db.select()
      .from(transactionsTable)
      .where(eq(transactionsTable.accountId, accountIds[0]))
      .orderBy(desc(transactionsTable.createdAt))
      .limit(20);

    recentTransactions = allTxns;

    for (const txn of allTxns) {
      if (txn.createdAt >= startOfMonth) {
        if (txn.type === "credit") monthlyIncome += txn.amount;
        else monthlySpending += txn.amount;
      }
      if (txn.status === "pending") pendingCount++;
    }
  }

  res.json(GetDashboardSummaryResponse.parse({
    totalBalance,
    monthlyIncome,
    monthlySpending,
    pendingTransactions: pendingCount,
    savingsGoalProgress: 0,
    accounts,
    recentTransactions,
  }));
});

export default router;
