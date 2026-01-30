import { Router, Request, Response, NextFunction } from "express";
import * as store from "../storage/store";
import * as authService from "../services/authService";
import { AppError } from "../middleware/errorHandler";

const router = Router();

// POST /v1/auth/register
router.post(
  "/register",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password, fullName } = req.body ?? {};
      const fieldErrors: Record<string, string> = {};
      if (!email || typeof email !== "string" || !email.trim())
        fieldErrors["email"] = "Required";
      if (!password || typeof password !== "string")
        fieldErrors["password"] = "Required";
      if (!fullName || typeof fullName !== "string" || !fullName.trim())
        fieldErrors["fullName"] = "Required";
      if (Object.keys(fieldErrors).length > 0) {
        next(
          new AppError(400, "VALIDATION_ERROR", "Invalid input", {
            fieldErrors,
          }),
        );
        return;
      }
      const existing = await store.getUserByEmail(email.trim());
      if (existing) {
        next(new AppError(409, "CONFLICT", "Email already registered"));
        return;
      }
      const passwordHash = await authService.hashPassword(password);
      const user = await store.createUser(
        email.trim(),
        fullName.trim(),
        passwordHash,
      );
      const session = authService.createSessionPayload(user.id, user.email);
      res.status(201).json(session);
    } catch (e) {
      next(e);
    }
  },
);

// POST /v1/auth/login
router.post(
  "/login",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body ?? {};
      const fieldErrors: Record<string, string> = {};
      if (!email || typeof email !== "string" || !email.trim())
        fieldErrors["email"] = "Required";
      if (!password || typeof password !== "string")
        fieldErrors["password"] = "Required";
      if (Object.keys(fieldErrors).length > 0) {
        next(
          new AppError(400, "VALIDATION_ERROR", "Invalid input", {
            fieldErrors,
          }),
        );
        return;
      }
      const user = await store.getUserByEmail(email.trim());
      if (!user) {
        next(
          new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password"),
        );
        return;
      }
      const ok = await authService.comparePassword(password, user.passwordHash);
      if (!ok) {
        next(
          new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password"),
        );
        return;
      }
      const session = authService.createSessionPayload(user.id, user.email);
      res.json(session);
    } catch (e) {
      next(e);
    }
  },
);

// POST /v1/auth/refresh
router.post(
  "/refresh",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { refreshToken } = req.body ?? {};
      if (!refreshToken || typeof refreshToken !== "string") {
        next(
          new AppError(400, "VALIDATION_ERROR", "Refresh token required", {
            fieldErrors: { refreshToken: "Required" },
          }),
        );
        return;
      }
      let payload: { userId: string; email: string; type: string };
      try {
        payload = authService.verifyToken(refreshToken);
      } catch {
        next(
          new AppError(401, "UNAUTHORIZED", "Invalid or expired refresh token"),
        );
        return;
      }
      if (payload.type !== "refresh") {
        next(new AppError(401, "UNAUTHORIZED", "Invalid token type"));
        return;
      }
      const user = await store.getUserById(payload.userId);
      if (!user) {
        next(new AppError(401, "UNAUTHORIZED", "User not found"));
        return;
      }
      const session = authService.createSessionPayload(user.id, user.email);
      res.json(session);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
