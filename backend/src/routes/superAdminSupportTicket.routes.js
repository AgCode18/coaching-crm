import express from "express";

import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  getAllSupportTickets,
  getSupportTicketById,
  updateSupportTicketStatus,
  updateSupportTicketPriority,
  assignSupportTicket,
  addSupportTicketReply,
  getSupportTicketStats,
} from "../controllers/superAdminSupportTicket.controller.js";

const router = express.Router();

router.use(protectSuperAdmin);

router.get("/stats", getSupportTicketStats);

router.get("/", getAllSupportTickets);

router.get("/:id", getSupportTicketById);

router.patch("/:id/status", updateSupportTicketStatus);

router.patch("/:id/priority", updateSupportTicketPriority);

router.patch("/:id/assign", assignSupportTicket);

router.post("/:id/replies", addSupportTicketReply);

export default router;
