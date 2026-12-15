import { Router } from "express";

import {
  createInstituteStudent,
  getInstituteStudents,
  getInstituteStudentById,
  updateInstituteStudent,
  updateInstituteStudentStatus,
} from "../controllers/instituteStudent.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  authorizeInstituteRoles,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

const router = Router();

// Authentication
router.use(instituteAuthMiddleware);

// Force temporary password change
router.use(requirePasswordChange);

// Valid subscription required
router.use(checkInstituteSubscription);

// Only institute users can access student management
router.use(authorizeInstituteRoles("OWNER", "ADMIN", "STAFF"));

// Create student admission
router.post("/", createInstituteStudent);

// Get all students
router.get("/", getInstituteStudents);

// Get student details
router.get("/:id", getInstituteStudentById);

// Update student
router.patch("/:id", updateInstituteStudent);

// Update student status
router.patch("/:id/status", updateInstituteStudentStatus);

export default router;
