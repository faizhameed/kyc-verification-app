import { Request, Response, NextFunction } from "express";
import { createLogger } from "../logger";

/**
 * Logs request start (method, path) and finish (statusCode, durationMs).
 * No PII: no body, query, or headers.
 */
export function requestLoggerMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const requestId = req.requestId;
  const start = Date.now();
  const log = createLogger({ requestId });

  log.info("request_start", { method: req.method, path: req.path });

  res.on("finish", () => {
    const durationMs = Date.now() - start;
    log.info("request_finish", {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs,
    });
  });

  next();
}
