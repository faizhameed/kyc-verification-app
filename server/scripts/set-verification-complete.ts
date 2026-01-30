/**
 * Testing script: set verification status for a user by email.
 * Run from server dir: npx ts-node scripts/set-verification-complete.ts <email> <status>
 *
 * Status: NOT_STARTED | IN_PROGRESS | APPROVED | REJECTED | MANUAL_REVIEW
 *
 * Examples:
 *   npx ts-node scripts/set-verification-complete.ts faiz@test.com APPROVED
 *   npx ts-node scripts/set-verification-complete.ts faiz@test.com REJECTED
 */
import path from "path";

require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

import { initStore } from "../src/storage/store";
import * as store from "../src/storage/store";
import type { VerificationStatusValue } from "../src/types";

const VALID_STATUSES: VerificationStatusValue[] = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "APPROVED",
  "REJECTED",
  "MANUAL_REVIEW",
];

async function main() {
  const email = process.argv[2];
  const statusArg = process.argv[3];

  if (!email || !statusArg) {
    console.error(
      "Usage: npx ts-node scripts/set-verification-complete.ts <email> <status>",
    );
    console.error("Status:", VALID_STATUSES.join(" | "));
    process.exit(1);
  }

  const status = statusArg.toUpperCase() as VerificationStatusValue;
  if (!VALID_STATUSES.includes(status)) {
    console.error("Invalid status. Must be one of:", VALID_STATUSES.join(", "));
    process.exit(1);
  }

  await initStore();
  const user = await store.getUserByEmail(email);
  if (!user) {
    console.error(`User not found: ${email}`);
    process.exit(1);
  }

  await store.setVerification(user.id, {
    status,
    updatedAt: new Date().toISOString(),
    details: { reasons: [] },
  });

  console.log(`Verification set to ${status} for ${email} (${user.id}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
