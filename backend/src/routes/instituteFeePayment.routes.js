import { Router } from "express";

import {
  createInstituteFeePayment,
  getInstituteFeePayments,
  getInstituteFeePaymentById,
  getInstituteStudentPaymentHistory,
  getInstituteFeePaymentSummary,
  getInstituteFeeReceipt,
} from "../controllers/instituteFeePayment.controller.js";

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

// Allowed institute roles
router.use(authorizeInstituteRoles("OWNER", "ADMIN", "STAFF"));

// Collect fee payment - OWNER / ADMIN
router.post(
  "/",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  createInstituteFeePayment,
);

// Payment summary
router.get("/summary", getInstituteFeePaymentSummary);

// Student payment history
router.get("/student/:studentId/history", getInstituteStudentPaymentHistory);

// Payment receipt
router.get("/:id/receipt", getInstituteFeeReceipt);

// Get all payments
router.get("/", getInstituteFeePayments);

// Get payment details
router.get("/:id", getInstituteFeePaymentById);

export default router;
