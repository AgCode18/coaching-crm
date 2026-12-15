import { Router } from "express";

import {
  createInstituteExpenseCategory,
  getInstituteExpenseCategories,
  updateInstituteExpenseCategory,
  createInstituteExpense,
  getInstituteExpenses,
  getInstituteExpenseById,
  updateInstituteExpense,
  deleteInstituteExpense,
  getInstituteExpenseSummary,
} from "../controllers/instituteExpense.controller.js";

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

// Allowed roles
router.use(authorizeInstituteRoles("OWNER", "ADMIN", "STAFF"));

// --------------------------------------------------
// Expense Categories
// --------------------------------------------------

// Create category - OWNER / ADMIN
router.post(
  "/categories",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  createInstituteExpenseCategory,
);

// Get categories
router.get("/categories", getInstituteExpenseCategories);

// Update category - OWNER / ADMIN
router.patch(
  "/categories/:id",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  updateInstituteExpenseCategory,
);

// --------------------------------------------------
// Expense Records
// --------------------------------------------------

// Expense summary
router.get("/summary", getInstituteExpenseSummary);

// Create expense - OWNER / ADMIN
router.post(
  "/",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  createInstituteExpense,
);

// Get all expenses
router.get("/", getInstituteExpenses);

// Get expense details
router.get("/:id", getInstituteExpenseById);

// Update expense - OWNER / ADMIN
router.patch(
  "/:id",
  authorizeInstituteRoles("OWNER", "ADMIN"),
  updateInstituteExpense,
);

// Delete expense - OWNER only
router.delete("/:id", authorizeInstituteRoles("OWNER"), deleteInstituteExpense);

export default router;
