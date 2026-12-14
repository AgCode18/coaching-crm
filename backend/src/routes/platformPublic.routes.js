import express from "express";

import { getPublicPlatformSettings } from "../controllers/superAdminPlatformSetting.controller.js";

const router = express.Router();

router.get("/settings", getPublicPlatformSettings);

export default router;
