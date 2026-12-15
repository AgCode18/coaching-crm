import express from "express";

import instituteAuthMiddleware from "../middleware/instituteAuth.middleware.js";

import {
  checkInstituteSubscription,
  requirePasswordChange,
} from "../middleware/instituteAccess.middleware.js";

import {
  getInstituteNotificationStats,
  getInstituteNotifications,
  getInstituteNotificationById,
  markInstituteNotificationRead,
  markAllInstituteNotificationsRead,
  markInstituteNotificationUnread,
} from "../controllers/instituteNotification.controller.js";

const router = express.Router();

// Authentication and institute access
router.use(instituteAuthMiddleware);
router.use(requirePasswordChange);
router.use(checkInstituteSubscription);

// Notification statistics
router.get("/stats", getInstituteNotificationStats);

// Get all notifications
router.get("/", getInstituteNotifications);

// Mark all notifications as read
router.patch("/read-all", markAllInstituteNotificationsRead);

// Get notification details
router.get("/:id", getInstituteNotificationById);

// Mark notification as read
router.patch("/:id/read", markInstituteNotificationRead);

// Mark notification as unread
router.patch("/:id/unread", markInstituteNotificationUnread);

export default router;
