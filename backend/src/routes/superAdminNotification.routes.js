import express from "express";

import { protectSuperAdmin } from "../middleware/superAdminAuth.js";

import {
  createNotification,
  getAllNotifications,
  getNotificationById,
  updateNotificationStatus,
  deleteNotification,
  getNotificationStats,
} from "../controllers/superAdminNotification.controller.js";

const router = express.Router();

router.use(protectSuperAdmin);

router.get("/stats", getNotificationStats);

router.post("/", createNotification);

router.get("/", getAllNotifications);

router.get("/:id", getNotificationById);

router.patch("/:id/status", updateNotificationStatus);

router.delete("/:id", deleteNotification);

export default router;
