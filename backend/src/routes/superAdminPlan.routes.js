import express from "express";
import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  createPlan,
  getAllPlans,
  getPlanById,
  updatePlan,
  updatePlanStatus,
} from "../controllers/superAdminPlan.controller.js";

const router = express.Router();

router.use(protectSuperAdmin);

router.post("/", createPlan);
router.get("/", getAllPlans);
router.get("/:id", getPlanById);
router.patch("/:id", updatePlan);
router.patch("/:id/status", updatePlanStatus);

export default router;
