import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import { UpdateMeBody, UpdateMeResponse, GetProofOfAddressResponse, GetMeResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.patch("/users/me", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const parsed = UpdateMeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db.update(usersTable)
    .set(parsed.data)
    .where(eq(usersTable.id, req.userId!))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(UpdateMeResponse.parse({
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    address: user.address,
    nationality: user.nationality,
    salary: user.salary,
    phone: user.phone,
    profilePhoto: user.profilePhoto,
    referralCode: user.referralCode,
    createdAt: user.createdAt,
  }));
});

router.get("/users/me/proof-of-address", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const pdfUrl = `/api/users/me/proof-of-address/download?userId=${req.userId}`;
  res.json(GetProofOfAddressResponse.parse({ url: pdfUrl }));
});

export default router;
