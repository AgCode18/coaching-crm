import { Router } from "express";

import {
  createInstituteStudent,
  getInstituteStudents,
  getInstituteStudentById,
  updateInstituteStudent,
  updateInstituteStudentStatus,
  deleteInstituteStudent,
} from "../controllers/instituteStudent.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  authorizeInstituteRoles,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

const router = Router();

// --------------------------------------------------
// Global Middlewares
// --------------------------------------------------

// Authentication
router.use(instituteAuthMiddleware);

// Force temporary password change
router.use(requirePasswordChange);

// Valid subscription required
router.use(checkInstituteSubscription);

// Allowed institute roles
router.use(
  authorizeInstituteRoles("OWNER", "ADMIN", "STAFF")
);

// --------------------------------------------------
// Student Routes
// --------------------------------------------------

// Create student admission
router.post("/", createInstituteStudent);

// Get all students
router.get("/", getInstituteStudents);

// Get student details
router.get("/:id", getInstituteStudentById);

// Update student status
router.patch("/:id/status", updateInstituteStudentStatus);

// Update student details
router.patch("/:id", updateInstituteStudent);

// Delete student
router.delete(
  "/:id",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  deleteInstituteStudent
);

export default router;