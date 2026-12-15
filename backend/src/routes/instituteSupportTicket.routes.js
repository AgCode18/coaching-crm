import express from "express";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  requirePasswordChange,
  authorizeInstituteRoles,
} from "../middleware/instituteAccess.middleware.js";

import {
  createInstituteSupportTicket,
  getInstituteSupportTickets,
  getInstituteSupportTicketById,
  replyInstituteSupportTicket,
  closeInstituteSupportTicket,
  getInstituteSupportTicketStats,
} from "../controllers/instituteSupportTicket.controller.js";

const router = express.Router();

// Authentication and institute access
router.use(instituteAuthMiddleware);
router.use(requirePasswordChange);
router.use(checkInstituteSubscription);

// OWNER, ADMIN and STAFF can access support tickets
router.use(authorizeInstituteRoles("OWNER", "ADMIN", "STAFF"));

// Ticket statistics
router.get("/stats", getInstituteSupportTicketStats);

// Get all tickets
router.get("/", getInstituteSupportTickets);

// Create ticket - OWNER and ADMIN only
router.post(
  "/",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  createInstituteSupportTicket,
);

// Get ticket details
router.get("/:id", getInstituteSupportTicketById);

// Reply to ticket
router.post("/:id/replies", replyInstituteSupportTicket);

// Close ticket - OWNER and ADMIN only
router.patch(
  "/:id/close",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  closeInstituteSupportTicket,
);

export default router;
