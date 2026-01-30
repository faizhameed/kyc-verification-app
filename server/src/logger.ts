/**
 * Structured logger. No PII: do not log email, names, tokens, document numbers, addresses, etc.
 * Safe: requestId, method, path, statusCode, durationMs, error code, generic message, stack.
 */

export type LogLevel = "info" | "error";

export interface LogContext {
  requestId?: string;
  [key: string]: unknown;
}

function formatLine(
  level: LogLevel,
  message: string,
  context?: LogContext,
): string {
  const { requestId, ...rest } = context || {};
  const payload: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(requestId && { requestId }),
    ...rest,
  };
  return JSON.stringify(payload);
}

export function createLogger(context: LogContext = {}) {
  return {
    info(message: string, meta?: Record<string, unknown>): void {
      const merged = { ...context, ...meta };
      process.stdout.write(formatLine("info", message, merged) + "\n");
    },
    error(message: string, meta?: Record<string, unknown>): void {
      const merged = { ...context, ...meta };
      process.stderr.write(formatLine("error", message, merged) + "\n");
    },
    child(extra: LogContext) {
      return createLogger({ ...context, ...extra });
    },
  };
}

export const rootLogger = createLogger();
