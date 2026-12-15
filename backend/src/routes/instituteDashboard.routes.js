import { Router } from "express";

import {
  getInstituteDashboardOverview,
  getInstituteMonthlyRevenue,
  getInstituteRecentActivities,
} from "../controllers/instituteDashboard.controller.js";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

const router = Router();


router.use(instituteAuthMiddleware);


router.use(requirePasswordChange);


router.use(checkInstituteSubscription);


router.get("/", getInstituteDashboardOverview);


router.get("/monthly-revenue", getInstituteMonthlyRevenue);


router.get("/recent-activities", getInstituteRecentActivities);

export default router;
