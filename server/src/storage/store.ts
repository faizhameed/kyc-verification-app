import storage from "node-persist";
import path from "path";
import { config } from "../config";
import type { User } from "../types";
import type { StoredSession } from "../types";
import type { OnboardingDraft } from "../types";
import type { VerificationStatus } from "../types";
import type { IdempotencyRecord } from "../types";

const USER_PREFIX = "user:";
const USER_BY_EMAIL_PREFIX = "userByEmail:";
const SESSION_PREFIX = "session:";
const ONBOARDING_PREFIX = "onboarding:";
const VERIFICATION_PREFIX = "verification:";
const IDEMPOTENCY_PREFIX = "idempotency:";
const META_USER_LAST_ID = "meta:userLastId";

let initialized = false;

export async function initStore(): Promise<void> {
  if (initialized) return;
  const dir = path.resolve(process.cwd(), config.storageDir);
  await storage.init({ dir, logging: false });
  initialized = true;
}

/** Clears all persisted data (users, sessions, onboarding, verification, idempotency). */
export async function clearStore(): Promise<void> {
  await initStore();
  await storage.clear();
}

// --- Users ---
async function nextUserId(): Promise<string> {
  const last = (await storage.getItem(META_USER_LAST_ID)) as number | undefined;
  const next = (last ?? 0) + 1;
  await storage.setItem(META_USER_LAST_ID, next);
  return `USR-${String(next).padStart(3, "0")}`;
}

export async function createUser(
  email: string,
  fullName: string,
  passwordHash: string,
): Promise<User> {
  const id = await nextUserId();
  const user: User = { id, email, fullName, passwordHash };
  await storage.setItem(USER_PREFIX + id, user);
  await storage.setItem(USER_BY_EMAIL_PREFIX + email.toLowerCase(), id);
  return user;
}

export async function getUserById(id: string): Promise<User | null> {
  return (await storage.getItem(USER_PREFIX + id)) as User | null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const id = (await storage.getItem(
    USER_BY_EMAIL_PREFIX + email.toLowerCase(),
  )) as string | null;
  if (!id) return null;
  return getUserById(id);
}

// --- Sessions ---
export async function createSession(
  userId: string,
  refreshToken: string,
  expiresAt: string,
): Promise<void> {
  const session: StoredSession = { userId, refreshToken, expiresAt };
  await storage.setItem(SESSION_PREFIX + userId, session);
}

export async function getSessionByUserId(
  userId: string,
): Promise<StoredSession | null> {
  return (await storage.getItem(
    SESSION_PREFIX + userId,
  )) as StoredSession | null;
}

export async function updateSession(
  userId: string,
  refreshToken: string,
  expiresAt: string,
): Promise<void> {
  await createSession(userId, refreshToken, expiresAt);
}

// --- Onboarding ---
export async function setOnboarding(
  userId: string,
  draft: OnboardingDraft,
): Promise<void> {
  await storage.setItem(ONBOARDING_PREFIX + userId, draft);
}

export async function getOnboarding(
  userId: string,
): Promise<OnboardingDraft | null> {
  return (await storage.getItem(
    ONBOARDING_PREFIX + userId,
  )) as OnboardingDraft | null;
}

// --- Verification ---
export async function setVerification(
  userId: string,
  data: VerificationStatus,
): Promise<void> {
  await storage.setItem(VERIFICATION_PREFIX + userId, data);
}

export async function getVerification(
  userId: string,
): Promise<VerificationStatus | null> {
  return (await storage.getItem(
    VERIFICATION_PREFIX + userId,
  )) as VerificationStatus | null;
}

// --- Idempotency ---
export async function getIdempotency(
  key: string,
): Promise<IdempotencyRecord | null> {
  const record = (await storage.getItem(
    IDEMPOTENCY_PREFIX + key,
  )) as IdempotencyRecord | null;
  if (!record) return null;
  if (new Date(record.expiresAt) < new Date()) {
    await storage.removeItem(IDEMPOTENCY_PREFIX + key);
    return null;
  }
  return record;
}

export async function setIdempotency(
  key: string,
  data: IdempotencyRecord,
): Promise<void> {
  await storage.setItem(IDEMPOTENCY_PREFIX + key, data);
}
