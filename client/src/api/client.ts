import type {
  ApiErrorBody,
  OnboardingDraft,
  Session,
  User,
  VerificationStatus,
} from "./types";

const BASE_URL =
  (process.env.EXPO_PUBLIC_API_URL as string) || "http://localhost:3000";

let accessToken: string | null = null;

/** Called on 401; should try refresh once and return new access token or null. */
let onUnauthorized: (() => Promise<string | null>) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function setUnauthorizedHandler(
  handler: (() => Promise<string | null>) | null,
) {
  onUnauthorized = handler;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function parseError(res: Response): Promise<ApiError> {
  let body: ApiErrorBody | null = null;
  try {
    body = (await res.json()) as ApiErrorBody;
  } catch {
    // ignore
  }
  const code = body?.error?.code ?? "UNKNOWN";
  const message = (body?.error?.message ?? res.statusText) || "Request failed";
  const fieldErrors = body?.error?.details?.fieldErrors;
  return new ApiError(res.status, code, message, fieldErrors);
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; _retried?: boolean } = {},
): Promise<T> {
  const { skipAuth, _retried, ...fetchOptions } = options;
  const url = `${BASE_URL}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((fetchOptions.headers as Record<string, string>) || {}),
  };
  if (!skipAuth && accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  const res = await fetch(url, { ...fetchOptions, headers });
  if (!res.ok) {
    if (res.status === 401 && !skipAuth && onUnauthorized && !_retried) {
      const newToken = await onUnauthorized();
      if (newToken) {
        accessToken = newToken;
        return apiRequest<T>(path, { ...options, _retried: true });
      }
      throw new ApiError(
        401,
        "UNAUTHORIZED",
        "Your session has expired. Please sign in again.",
      );
    }
    throw await parseError(res);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// Auth endpoints
export async function login(email: string, password: string): Promise<Session> {
  return apiRequest<Session>("/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    skipAuth: true,
  });
}

export async function register(
  email: string,
  password: string,
  fullName: string,
): Promise<Session> {
  return apiRequest<Session>("/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, fullName }),
    skipAuth: true,
  });
}

export async function refresh(refreshToken: string): Promise<Session> {
  return apiRequest<Session>("/v1/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
    skipAuth: true,
  });
}

export async function getMe(): Promise<User> {
  return apiRequest<User>("/v1/me", { method: "GET" });
}

export async function getVerificationStatus(): Promise<VerificationStatus> {
  return apiRequest<VerificationStatus>("/v1/verification/status", {
    method: "GET",
  });
}

export async function getOnboarding(): Promise<OnboardingDraft | null> {
  const res = await apiRequest<{ draft: OnboardingDraft | null }>(
    "/v1/onboarding",
    { method: "GET" },
  );
  return res.draft ?? null;
}

export async function submitOnboarding(
  draft: OnboardingDraft,
  idempotencyKey: string,
): Promise<void> {
  return apiRequest("/v1/onboarding/submit", {
    method: "POST",
    body: JSON.stringify({ draft }),
    headers: {
      "Idempotency-Key": idempotencyKey,
    },
  });
}
