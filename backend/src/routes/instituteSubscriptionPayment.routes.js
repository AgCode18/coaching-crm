import express from "express";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  allowRenewalAccess,
  authorizeInstituteRoles,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

import {
  createInstituteRenewalOrder,
  verifyInstituteRenewalPayment,
  markInstituteRenewalPaymentFailed,
} from "../controllers/instituteSubscriptionPayment.controller.js";

const router = express.Router();

// Common protection for all renewal payment routes
router.use(instituteAuthMiddleware);
router.use(requirePasswordChange);
router.use(allowRenewalAccess);
router.use(authorizeInstituteRoles("OWNER", "ADMIN"));

// Create Razorpay renewal order
router.post("/order", createInstituteRenewalOrder);

// Verify Razorpay payment
router.post("/verify", verifyInstituteRenewalPayment);

// Update failed payment status
router.post("/failed", markInstituteRenewalPaymentFailed);

export default router;
