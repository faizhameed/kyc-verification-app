import { Router, Response, NextFunction } from "express";
import type { AuthRequest } from "../middleware/auth";
import * as store from "../storage/store";
import { AppError } from "../middleware/errorHandler";

const router = Router();

// GET /v1/verification/status
router.get(
  "/status",
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId;
      if (!userId) {
        next(new AppError(401, "UNAUTHORIZED", "Not authenticated"));
        return;
      }
      const data = await store.getVerification(userId);
      if (!data) {
        res.json({
          status: "NOT_STARTED",
          updatedAt: new Date().toISOString(),
          details: { reasons: [] },
        });
        return;
      }
      res.json(data);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
