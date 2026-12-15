import express from "express";

import {
  createAdminOnlineFeePaymentOrder,
  verifyAdminOnlineFeePayment,
  markAdminOnlineFeePaymentFailed,
} from "../controllers/instituteAdminOnlineFeePayment.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  authorizeInstituteRoles,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

const router = express.Router();

// Institute Admin authentication
router.use(instituteAuthMiddleware);

// Require password update before accessing payment APIs
router.use(requirePasswordChange);

// Only institutes with valid subscriptions can collect fees
router.use(checkInstituteSubscription);
a
// Only OWNER and ADMIN can initiate online payments
router.use(authorizeInstituteRoles("OWNER", "ADMIN"));

// Create Razorpay order
router.post("/order", createAdminOnlineFeePaymentOrder);

// Verify Razorpay payment
router.post("/verify", verifyAdminOnlineFeePayment);

// Mark payment as failed
router.post("/failed", markAdminOnlineFeePaymentFailed);

export default router;
