import express from "express";

import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  getSuperAdminProfile,
  updateSuperAdminProfile,
  changeSuperAdminPassword,
} from "../controllers/superAdminProfile.controller.js";

const router = express.Router();

router.use(protectSuperAdmin);

// Get profile
router.get("/", getSuperAdminProfile);

// Update profile
router.patch("/", updateSuperAdminProfile);

// Change password
router.patch("/change-password", changeSuperAdminPassword);

export default router;
