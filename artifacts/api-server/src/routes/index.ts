import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import accountsRouter from "./accounts";
import savingsRouter from "./savings";
import creditCardsRouter from "./credit-cards";
import paymentsRouter from "./payments";
import creditScoreRouter from "./credit-score";
import notificationsRouter from "./notifications";
import referralsRouter from "./referrals";
import billsRouter from "./bills";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(accountsRouter);
router.use(savingsRouter);
router.use(creditCardsRouter);
router.use(paymentsRouter);
router.use(creditScoreRouter);
router.use(notificationsRouter);
router.use(referralsRouter);
router.use(billsRouter);

export default router;
