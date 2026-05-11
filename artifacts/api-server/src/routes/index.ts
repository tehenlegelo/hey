import { Router, type IRouter } from "express";
import healthRouter from "./health";
import screenRouter from "./screen";
import authRouter from "./auth";
import adminRouter from "./admin";
import { requireKey } from "../middleware/requireKey";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(adminRouter);
router.use("/screen", requireKey);
router.use(screenRouter);

export default router;
