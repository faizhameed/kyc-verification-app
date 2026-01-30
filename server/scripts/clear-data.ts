/**
 * Clears all persisted data (users, sessions, onboarding, verification, idempotency).
 * Run from server dir: npm run clear-data
 */
import path from "path";

require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

import { clearStore } from "../src/storage/store";

async function main() {
  await clearStore();
  console.log("All data cleared.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
