import express from "express";

import {
  createOnlineFeePaymentOrder,
  verifyOnlineFeePayment,
  markOnlineFeePaymentFailed,
} from "../controllers/instituteOnlineFeePayment.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  authorizeInstituteRoles,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

const router = express.Router();

// INSTITUTE ADMIN AUTHENTICATION
router.use(instituteAuthMiddleware);

// REQUIRE PASSWORD CHANGE CHECK
router.use(requirePasswordChange);

// ACTIVE SUBSCRIPTION CHECK
router.use(checkInstituteSubscription);

// ONLY OWNER AND ADMIN CAN ACCESS
router.use(authorizeInstituteRoles("OWNER", "ADMIN"));

// CREATE RAZORPAY ORDER
router.post("/order", createOnlineFeePaymentOrder);

// VERIFY RAZORPAY PAYMENT
router.post("/verify", verifyOnlineFeePayment);

// MARK PAYMENT FAILED
router.post("/failed", markOnlineFeePaymentFailed);

export default router;
