import { Request, Response, NextFunction } from "express";
import { randomUUID } from "crypto";

const HEADER = "x-request-id";

export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const id = (req.headers[HEADER] as string) || randomUUID();
  req.requestId = id;
  res.setHeader(HEADER, id);
  next();
}
