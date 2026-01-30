import { Router, Response, NextFunction } from "express";
import type { AuthRequest } from "../middleware/auth";
import * as store from "../storage/store";
import { AppError } from "../middleware/errorHandler";

const router = Router();

// GET /v1/me
router.get("/", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId;
    if (!userId) {
      next(new AppError(401, "UNAUTHORIZED", "Not authenticated"));
      return;
    }
    const user = await store.getUserById(userId);
    if (!user) {
      next(new AppError(404, "NOT_FOUND", "User not found"));
      return;
    }
    res.json({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
    });
  } catch (e) {
    next(e);
  }
});

export default router;
