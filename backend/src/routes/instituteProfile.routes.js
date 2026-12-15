import { Router } from "express";

import {
  getInstituteProfileDetails,
  updateInstituteProfile,
} from "../controllers/instituteProfile.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

const router = Router();

// Authentication
router.use(instituteAuthMiddleware);

// Force temporary password change
router.use(requirePasswordChange);

// Valid subscription required
router.use(checkInstituteSubscription);

// Get institute profile
router.get("/", getInstituteProfileDetails);

// Update institute profile
router.patch("/", updateInstituteProfile);

export default router;
