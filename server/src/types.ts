// User (stored: includes passwordHash; API response omits it)
export interface User {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
}

export interface UserResponse {
  id: string;
  email: string;
  fullName: string;
}

// Session
export interface SessionPayload {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

export interface StoredSession {
  userId: string;
  refreshToken: string;
  expiresAt: string;
}

// Onboarding draft
export interface OnboardingProfile {
  fullName: string;
  dateOfBirth: string;
  nationality: string;
}

export interface OnboardingDocument {
  documentType: string;
  documentNumber: string;
}

export interface OnboardingAddress {
  addressLine1: string;
  city: string;
  country: string;
}

export interface OnboardingConsents {
  termsAccepted: boolean;
}

export interface OnboardingDraft {
  profile: OnboardingProfile;
  document: OnboardingDocument;
  address: OnboardingAddress;
  consents: OnboardingConsents;
}

// Verification status
export type VerificationStatusValue =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "APPROVED"
  | "REJECTED"
  | "MANUAL_REVIEW";

export interface VerificationStatus {
  status: VerificationStatusValue;
  updatedAt: string;
  details: { reasons: string[] };
}

// API error shape (instructions)
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: { fieldErrors?: Record<string, string> };
  };
}

// JWT payload
export interface JwtPayload {
  userId: string;
  email: string;
  type: "access" | "refresh";
}

// Idempotency
export type IdempotencyStatus = "processing" | "completed" | "failed";

export interface IdempotencyRecord {
  status: IdempotencyStatus;
  result?: unknown;
  errorCode?: string;
  errorMessage?: string;
  createdAt: string;
  expiresAt: string;
}
