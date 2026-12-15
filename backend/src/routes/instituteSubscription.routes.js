import express from "express";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  allowRenewalAccess,
  authorizeInstituteRoles,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

import {
  getCurrentSubscription,
  getSubscriptionHistory,
  getRenewalEligibility,
} from "../controllers/instituteSubscription.controller.js";

const router = express.Router();

// Authentication
router.use(instituteAuthMiddleware);
router.use(requirePasswordChange);

// Allow access even when subscription has expired
router.use(allowRenewalAccess);

// Only OWNER and ADMIN can access subscription management
router.use(authorizeInstituteRoles("OWNER", "ADMIN"));

// Current subscription details
router.get("/", getCurrentSubscription);

// Subscription history
router.get("/history", getSubscriptionHistory);

// Renewal eligibility
router.get("/renewal-eligibility", getRenewalEligibility);

export default router;
