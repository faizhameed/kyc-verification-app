import { Request, Response, NextFunction } from "express";
import type { ApiErrorBody } from "../types";
import { createLogger } from "../logger";

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "INVALID_CREDENTIALS"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: ErrorCode,
    message: string,
    public details?: { fieldErrors?: Record<string, string> },
  ) {
    super(message);
    this.name = "AppError";
  }
}

function getStack(err: unknown): string | undefined {
  if (err instanceof Error && err.stack) return err.stack;
  return undefined;
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = req.requestId;
  const log = createLogger({ requestId });

  const meta: Record<string, unknown> = {
    stack: getStack(err),
  };

  if (err instanceof AppError) {
    // Log without PII: code and statusCode only; do not log err.details or err.message (may contain user input)
    log.error("request_error", {
      ...meta,
      code: err.code,
      statusCode: err.statusCode,
    });
    const body: ApiErrorBody = {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details && { details: err.details }),
      },
    };
    res.status(err.statusCode).json(body);
    return;
  }

  const message = err instanceof Error ? err.message : String(err);
  log.error("request_error", {
    ...meta,
    code: "INTERNAL_ERROR",
    statusCode: 500,
    message,
  });

  const body: ApiErrorBody = {
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    },
  };
  res.status(500).json(body);
}
