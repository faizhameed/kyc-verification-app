import { Router } from "express";
import authRoutes from "./auth";
import meRoutes from "./me";
import onboardingRoutes from "./onboarding";
import verificationRoutes from "./verification";
import { authMiddleware } from "../middleware/auth";

const router = Router();

router.use("/auth", authRoutes);
router.use("/me", authMiddleware, meRoutes);
router.use("/onboarding", authMiddleware, onboardingRoutes);
router.use("/verification", authMiddleware, verificationRoutes);

export default router;
