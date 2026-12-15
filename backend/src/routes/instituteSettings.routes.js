import express from "express";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  requirePasswordChange,
  checkInstituteSubscription,
  authorizeInstituteRoles,
} from "../middleware/instituteAccess.middleware.js";

import {
  getInstituteSettings,
  updateInstituteSettings,
  resetInstituteSettings,
} from "../controllers/instituteSettings.controller.js";

const router = express.Router();

// Authentication and access protection
router.use(instituteAuthMiddleware);
router.use(requirePasswordChange);
router.use(checkInstituteSubscription);

// Only OWNER and ADMIN can manage institute settings
router.use(authorizeInstituteRoles("OWNER", "ADMIN"));

// Get all institute settings
router.get("/", getInstituteSettings);

// Update a specific settings section
router.patch("/:section", updateInstituteSettings);

// Reset a specific settings section
router.post("/:section/reset", resetInstituteSettings);

export default router;
