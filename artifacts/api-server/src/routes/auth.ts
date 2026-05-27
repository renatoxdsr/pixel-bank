import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { signToken, requireAuth, type AuthenticatedRequest } from "../middlewares/auth";
import { LoginBody, SignupBody, GetMeResponse } from "@workspace/api-zod";

const router: IRouter = Router();

function generateReferralCode(): string {
  return "PBG" + Math.random().toString(36).substring(2, 8).toUpperCase();
}

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const token = signToken(user.id);
  const safeUser = GetMeResponse.parse({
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
  });

  res.json({ token, user: safeUser });
});

router.post("/auth/signup", async (req, res): Promise<void> => {
  const parsed = SignupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, password, firstName, lastName, address, nationality, salary, phone, profilePhoto, documentPhoto } = parsed.data;

  const [existing] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, email));
  if (existing) {
    res.status(400).json({ error: "Email already registered" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const referralCode = generateReferralCode();

  const [user] = await db.insert(usersTable).values({
    firstName,
    lastName,
    email,
    passwordHash,
    address,
    nationality,
    salary: salary ?? null,
    phone: phone ?? null,
    profilePhoto: profilePhoto ?? null,
    documentPhoto: documentPhoto ?? null,
    referralCode,
  }).returning();

  const token = signToken(user.id);
  const safeUser = GetMeResponse.parse({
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
  });

  res.status(201).json({ token, user: safeUser });
});

router.post("/auth/logout", (_req, res): Promise<void> => {
  res.json({ success: true });
  return Promise.resolve();
});

router.get("/auth/me", requireAuth, async (req: AuthenticatedRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }
  res.json(GetMeResponse.parse({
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

export default router;
