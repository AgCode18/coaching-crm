import { Router } from "express";

import {
  getInstitutePaymentGateway,
  saveInstitutePaymentGateway,
  updateInstitutePaymentGatewayStatus,
} from "../controllers/institutePaymentGateway.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  authorizeInstituteRoles,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

const router = Router();

// Authentication
router.use(instituteAuthMiddleware);

// Password change enforcement
router.use(requirePasswordChange);

// Subscription validation
router.use(checkInstituteSubscription);

// Only OWNER and ADMIN can manage payment gateway
router.use(authorizeInstituteRoles("OWNER", "ADMIN"));

// Get gateway configuration
router.get("/", getInstitutePaymentGateway);

// Save or update gateway credentials
router.put("/", saveInstitutePaymentGateway);

// Activate / deactivate gateway
router.patch("/status", updateInstitutePaymentGatewayStatus);

export default router;
