// User (API /v1/me)
export interface User {
  id: string;
  email: string;
  fullName: string;
}

// Session (login, register, refresh)
export interface Session {
  accessToken: string;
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

// API error shape
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: { fieldErrors?: Record<string, string> };
  };
}
