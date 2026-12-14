import express from "express";

import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  getAllAuditLogs,
  getAuditLogById,
  getAuditLogStats,
} from "../controllers/superAdminAuditLog.controller.js";

const router = express.Router();

router.use(protectSuperAdmin);

// Statistics
router.get("/stats", getAuditLogStats);

// All audit logs with filters
router.get("/", getAllAuditLogs);

// Single audit log details
router.get("/:id", getAuditLogById);

export default router;
