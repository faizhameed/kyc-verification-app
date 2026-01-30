import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import type { JwtPayload } from "../types";
import { AppError } from "./errorHandler";

export interface AuthRequest extends Request {
  userId?: string;
  email?: string;
}

export function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    next(
      new AppError(
        401,
        "UNAUTHORIZED",
        "Missing or invalid Authorization header",
      ),
    );
    return;
  }
  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as JwtPayload;
    if (decoded.type !== "access") {
      next(new AppError(401, "UNAUTHORIZED", "Invalid token type"));
      return;
    }
    req.userId = decoded.userId;
    req.email = decoded.email;
    next();
  } catch {
    next(new AppError(401, "UNAUTHORIZED", "Invalid or expired token"));
  }
}
