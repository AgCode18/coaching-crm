import express from "express";

import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  getAllPlatformSettings,
  getPlatformSettingsByCategory,
  updatePlatformSetting,
  getMaintenanceMode,
  updateMaintenanceMode,
} from "../controllers/superAdminPlatformSetting.controller.js";

const router = express.Router();


// Super Admin protected routes
router.use(protectSuperAdmin);

router.get("/", getAllPlatformSettings);

router.get("/maintenance", getMaintenanceMode);

router.patch("/maintenance", updateMaintenanceMode);

router.get("/category/:category", getPlatformSettingsByCategory);

router.patch("/:key", updatePlatformSetting);

export default router;
