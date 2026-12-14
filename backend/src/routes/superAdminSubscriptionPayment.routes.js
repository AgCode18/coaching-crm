import express from "express";
import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  createSubscriptionPaymentOrder,
  verifySubscriptionPayment,
  markSubscriptionPaymentFailed,
  getAllSubscriptionPayments,
  getSubscriptionPaymentById,
} from "../controllers/superAdminSubscriptionPayment.controller.js";

const router = express.Router();

router.use(protectSuperAdmin);

router.post("/create-order", createSubscriptionPaymentOrder);
router.post("/verify", verifySubscriptionPayment);
router.post("/failed", markSubscriptionPaymentFailed);

router.get("/", getAllSubscriptionPayments);
router.get("/:id", getSubscriptionPaymentById);

export default router;
