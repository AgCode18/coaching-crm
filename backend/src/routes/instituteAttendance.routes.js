import { Router } from "express";

import {
  markInstituteAttendance,
  getInstituteBatchAttendance,
  getInstituteAttendanceHistory,
  updateInstituteAttendance,
  getInstituteAttendanceSummary,
} from "../controllers/instituteAttendance.controller.js";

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

// Only institute users can access attendance
router.use(authorizeInstituteRoles("OWNER", "ADMIN", "STAFF"));

// Mark attendance - OWNER, ADMIN and STAFF
router.post("/", markInstituteAttendance);

// Get attendance history
router.get("/", getInstituteAttendanceHistory);

// Get attendance summary
router.get("/summary", getInstituteAttendanceSummary);

// Get attendance of a particular batch
router.get("/batch/:batchId", getInstituteBatchAttendance);

// Update individual attendance record
router.patch(
  "/:id",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  updateInstituteAttendance,
);

export default router;
