import express from "express";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  requirePasswordChange,
  authorizeInstituteRoles,
} from "../middleware/instituteAccess.middleware.js";

import {
  getInstituteOverallReport,
  getInstituteStudentReport,
  getInstituteAttendanceReport,
  getInstituteFeeReport,
  getInstituteExpenseReport,
  getInstituteMonthlyFinancialReport,
} from "../controllers/instituteReport.controller.js";

const router = express.Router();

// Protected institute access
router.use(instituteAuthMiddleware);
router.use(requirePasswordChange);
router.use(checkInstituteSubscription);

// Reports access: OWNER and ADMIN only
router.use(authorizeInstituteRoles("OWNER", "ADMIN"));

// Overall institute report
router.get("/overview", getInstituteOverallReport);

// Student report
router.get("/students", getInstituteStudentReport);

// Attendance report
router.get("/attendance", getInstituteAttendanceReport);

// Fee collection report
router.get("/fees", getInstituteFeeReport);

// Expense report
router.get("/expenses", getInstituteExpenseReport);

// Monthly income, expense and profit report
router.get("/monthly-financial", getInstituteMonthlyFinancialReport);

export default router;
