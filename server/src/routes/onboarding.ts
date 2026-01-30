import { Router, Response, NextFunction } from "express";
import type { AuthRequest } from "../middleware/auth";
import * as store from "../storage/store";
import { AppError } from "../middleware/errorHandler";
import type { OnboardingDraft } from "../types";

const router = Router();

function validateDraft(
  draft: unknown,
):
  | { ok: true; data: OnboardingDraft }
  | { ok: false; fieldErrors: Record<string, string> } {
  if (!draft || typeof draft !== "object") {
    return { ok: false, fieldErrors: { draft: "Required" } };
  }
  const d = draft as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};
  const profile = d.profile;
  if (!profile || typeof profile !== "object") {
    fieldErrors["draft.profile"] = "Required";
  } else {
    const p = profile as Record<string, unknown>;
    if (
      !p.fullName ||
      typeof p.fullName !== "string" ||
      !String(p.fullName).trim()
    )
      fieldErrors["draft.profile.fullName"] = "Required";
    if (!p.dateOfBirth || typeof p.dateOfBirth !== "string")
      fieldErrors["draft.profile.dateOfBirth"] = "Required";
    if (
      !p.nationality ||
      typeof p.nationality !== "string" ||
      !String(p.nationality).trim()
    )
      fieldErrors["draft.profile.nationality"] = "Required";
  }
  const document = d.document;
  if (!document || typeof document !== "object") {
    fieldErrors["draft.document"] = "Required";
  } else {
    const doc = document as Record<string, unknown>;
    if (
      !doc.documentType ||
      typeof doc.documentType !== "string" ||
      !String(doc.documentType).trim()
    )
      fieldErrors["draft.document.documentType"] = "Required";
    if (
      !doc.documentNumber ||
      typeof doc.documentNumber !== "string" ||
      !String(doc.documentNumber).trim()
    )
      fieldErrors["draft.document.documentNumber"] = "Required";
  }
  const address = d.address;
  if (!address || typeof address !== "object") {
    fieldErrors["draft.address"] = "Required";
  } else {
    const a = address as Record<string, unknown>;
    if (
      !a.addressLine1 ||
      typeof a.addressLine1 !== "string" ||
      !String(a.addressLine1).trim()
    )
      fieldErrors["draft.address.addressLine1"] = "Required";
    if (!a.city || typeof a.city !== "string" || !String(a.city).trim())
      fieldErrors["draft.address.city"] = "Required";
    if (
      !a.country ||
      typeof a.country !== "string" ||
      !String(a.country).trim()
    )
      fieldErrors["draft.address.country"] = "Required";
  }
  const consents = d.consents;
  if (!consents || typeof consents !== "object") {
    fieldErrors["draft.consents"] = "Required";
  } else {
    const c = consents as Record<string, unknown>;
    if (c.termsAccepted !== true)
      fieldErrors["draft.consents.termsAccepted"] = "Must be true";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }
  const data: OnboardingDraft = {
    profile: d.profile as OnboardingDraft["profile"],
    document: d.document as OnboardingDraft["document"],
    address: d.address as OnboardingDraft["address"],
    consents: d.consents as OnboardingDraft["consents"],
  };
  return { ok: true, data };
}

// GET /v1/onboarding — returns current user's draft for edit/prefill
router.get("/", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.userId;
    if (!userId) {
      next(new AppError(401, "UNAUTHORIZED", "Not authenticated"));
      return;
    }
    const draft = await store.getOnboarding(userId);
    res.json({ draft: draft ?? null });
  } catch (e) {
    next(e);
  }
});

// POST /v1/onboarding/submit
router.post(
  "/submit",
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId;
      if (!userId) {
        next(new AppError(401, "UNAUTHORIZED", "Not authenticated"));
        return;
      }

      // Check idempotency key
      const idempotencyKey = req.headers["idempotency-key"] as
        | string
        | undefined;
      if (
        !idempotencyKey ||
        typeof idempotencyKey !== "string" ||
        !idempotencyKey.trim()
      ) {
        next(
          new AppError(
            400,
            "VALIDATION_ERROR",
            "Idempotency-Key header required",
          ),
        );
        return;
      }

      const existing = await store.getIdempotency(idempotencyKey);
      if (existing) {
        if (existing.status === "completed") {
          res.status(200).json(existing.result);
          return;
        }
        if (existing.status === "processing") {
          next(
            new AppError(409, "CONFLICT", "Request is already being processed"),
          );
          return;
        }
        // If failed, allow retry (fall through)
      }

      // Mark as processing
      const ttlHours = 24;
      const expiresAt = new Date(
        Date.now() + ttlHours * 3600 * 1000,
      ).toISOString();
      await store.setIdempotency(idempotencyKey, {
        status: "processing",
        createdAt: new Date().toISOString(),
        expiresAt,
      });

      // Validate and process
      const { draft } = req.body ?? {};
      const result = validateDraft(draft);
      if (!result.ok) {
        await store.setIdempotency(idempotencyKey, {
          status: "failed",
          errorCode: "VALIDATION_ERROR",
          errorMessage: "Invalid input",
          createdAt: new Date().toISOString(),
          expiresAt,
        });
        next(
          new AppError(400, "VALIDATION_ERROR", "Invalid input", {
            fieldErrors: result.fieldErrors,
          }),
        );
        return;
      }

      await store.setOnboarding(userId, result.data);
      const status = await store.getVerification(userId);
      if (!status || status.status === "NOT_STARTED") {
        await store.setVerification(userId, {
          status: "IN_PROGRESS",
          updatedAt: new Date().toISOString(),
          details: { reasons: [] },
        });
      }

      const responseBody = { ok: true };
      await store.setIdempotency(idempotencyKey, {
        status: "completed",
        result: responseBody,
        createdAt: new Date().toISOString(),
        expiresAt,
      });

      res.status(200).json(responseBody);
    } catch (e) {
      next(e);
    }
  },
);

export default router;
