import express from "express";
import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  getSuperAdminDashboard,
  getDashboardOverview,
  getMonthlyRevenue,
  getRecentPayments,
  getRecentInstitutes,
  getRecentActivities,
} from "../controllers/superAdminDashboard.controller.js";

const router = express.Router();

router.use(protectSuperAdmin);


router.get("/", getSuperAdminDashboard);
router.get("/overview", getDashboardOverview);
router.get("/monthly-revenue", getMonthlyRevenue);
router.get("/recent-payments", getRecentPayments);
router.get("/recent-institutes", getRecentInstitutes);
router.get("/recent-activities", getRecentActivities);

export default router;
