import { Router, type IRouter } from "express";
import { db, referralsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import { ListReferralsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/referrals", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const [user] = await db.select({ referralCode: usersTable.referralCode })
    .from(usersTable)
    .where(eq(usersTable.id, req.userId!));

  const referrals = await db.select()
    .from(referralsTable)
    .where(eq(referralsTable.referrerId, req.userId!))
    .orderBy(referralsTable.joinedAt);

  const totalRewards = referrals
    .filter(r => r.status === "completed")
    .reduce((s, r) => s + r.reward, 0);

  const pendingRewards = referrals
    .filter(r => r.status === "pending")
    .reduce((s, r) => s + r.reward, 0);

  res.json(ListReferralsResponse.parse({
    referralCode: user.referralCode,
    totalRewards,
    pendingRewards,
    referrals: referrals.map(r => ({
      id: r.id,
      name: r.refereeName,
      status: r.status,
      reward: r.reward,
      joinedAt: r.joinedAt,
    })),
  }));
});

export default router;
