import { Router } from "express";

import {
  createInstituteFee,
  getInstituteFees,
  getInstituteFeeById,
  updateInstituteFee,
  getInstituteStudentFeeHistory,
  getInstituteFeeSummary,
} from "../controllers/instituteFee.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  authorizeInstituteRoles,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

const router = Router();

// Authentication
router.use(instituteAuthMiddleware);

// Force password change
router.use(requirePasswordChange);

// Subscription validation
router.use(checkInstituteSubscription);

// Institute role access
router.use(authorizeInstituteRoles("OWNER", "ADMIN", "STAFF"));

// Create student fee - OWNER and ADMIN
router.post("/", authorizeInstituteRoles("OWNER", "ADMIN"), createInstituteFee);

// Fee summary
router.get("/summary", getInstituteFeeSummary);

// Student fee history
router.get("/student/:studentId/history", getInstituteStudentFeeHistory);

// Get all fees
router.get("/", getInstituteFees);

// Get fee details
router.get("/:id", getInstituteFeeById);

// Update fee - OWNER and ADMIN
router.patch(
  "/:id",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  updateInstituteFee,
);

export default router;
