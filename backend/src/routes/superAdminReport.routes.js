import express from "express";

import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  getPlatformOverviewReport,
  getInstituteReport,
  getSubscriptionReport,
  getPaymentReport,
  getUserReport,
  getAuditLogReport,
  exportReportCsv,
} from "../controllers/superAdminReport.controller.js";

const router = express.Router();

router.use(protectSuperAdmin);

// Overall dashboard report
router.get("/overview", getPlatformOverviewReport);

// Individual reports
router.get("/institutes", getInstituteReport);
router.get("/subscriptions", getSubscriptionReport);
router.get("/payments", getPaymentReport);
router.get("/users", getUserReport);
router.get("/audit-logs", getAuditLogReport);

// CSV export
router.get("/export/:type", exportReportCsv);

export default router;
