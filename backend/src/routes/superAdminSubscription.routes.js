import express from "express";
import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  createSubscription,
  getAllSubscriptions,
  getSubscriptionById,
  updateSubscriptionStatus,
  extendSubscription,
} from "../controllers/superAdminSubscription.controller.js";

const router = express.Router();

router.use(protectSuperAdmin);

// Create / Assign subscription
router.post("/", createSubscription);

// Get all subscriptions
router.get("/", getAllSubscriptions);

// Get subscription details
router.get("/:id", getSubscriptionById);

// Update subscription status
router.patch("/:id/status", updateSubscriptionStatus);

// Extend subscription
router.patch("/:id/extend", extendSubscription);

export default router;
