import { Router } from "express";

import {
  createInstituteStaff,
  getInstituteStaff,
  getInstituteStaffById,
  updateInstituteStaff,
  updateInstituteStaffStatus,
} from "../controllers/instituteStaff.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  authorizeInstituteRoles,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

const router = Router();

// Authentication required
router.use(instituteAuthMiddleware);

// Temporary password must be changed first
router.use(requirePasswordChange);

// Valid subscription required
router.use(checkInstituteSubscription);

// Only OWNER and ADMIN can manage staff
router.use(authorizeInstituteRoles("OWNER", "ADMIN"));

// Create staff
router.post("/", createInstituteStaff);

// Get all staff
router.get("/", getInstituteStaff);

// Get staff details
router.get("/:id", getInstituteStaffById);

// Update staff
router.patch("/:id", updateInstituteStaff);

// Activate / deactivate staff
router.patch("/:id/status", updateInstituteStaffStatus);

export default router;
