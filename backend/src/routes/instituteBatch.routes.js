import { Router } from "express";

import {
  createInstituteBatch,
  getInstituteBatches,
  getInstituteBatchById,
  updateInstituteBatch,
  updateInstituteBatchStatus,
} from "../controllers/instituteBatch.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  authorizeInstituteRoles,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

const router = Router();

// Authentication
router.use(instituteAuthMiddleware);

// Force password change if required
router.use(requirePasswordChange);

// Subscription validation
router.use(checkInstituteSubscription);

// Institute role access
router.use(authorizeInstituteRoles("OWNER", "ADMIN", "STAFF"));

// Create batch
router.post(
  "/",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  createInstituteBatch,
);

// Get all batches
router.get("/", getInstituteBatches);

// Get batch details
router.get("/:id", getInstituteBatchById);

// Update batch
router.patch(
  "/:id",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  updateInstituteBatch,
);

// Activate / Deactivate batch
router.patch(
  "/:id/status",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  updateInstituteBatchStatus,
);

export default router;
