
import { Router } from "express";

import {
  createInstituteCourse,
  getInstituteCourses,
  getInstituteCourseById,
  updateInstituteCourse,
  updateInstituteCourseStatus,
} from "../controllers/instituteCourse.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  authorizeInstituteRoles,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

const router = Router();

// Authentication
router.use(instituteAuthMiddleware);

// Require password change if temporary password is used
router.use(requirePasswordChange);

// Check valid institute subscription
router.use(checkInstituteSubscription);

// Course access permissions
router.use(
  authorizeInstituteRoles("OWNER", "ADMIN", "STAFF")
);

// Create course - OWNER and ADMIN only
router.post(
  "/",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  createInstituteCourse
);

// Get all courses
router.get("/", getInstituteCourses);

// Get course details
router.get("/:id", getInstituteCourseById);

// Update course - OWNER and ADMIN only
router.patch(
  "/:id",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  updateInstituteCourse
);

// Activate / Deactivate course - OWNER and ADMIN only
router.patch(
  "/:id/status",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  updateInstituteCourseStatus
);

export default router;
