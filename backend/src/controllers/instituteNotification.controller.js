import {
  getInstituteNotificationStatsService,
  getInstituteNotificationsService,
  getInstituteNotificationByIdService,
  markInstituteNotificationReadService,
  markAllInstituteNotificationsReadService,
  markInstituteNotificationUnreadService,
} from "../services/instituteNotification.service.js";

// Get notification statistics
export const getInstituteNotificationStats = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;

    const stats = await getInstituteNotificationStatsService(instituteId);

    return res.status(200).json({
      success: true,
      message: "Notification statistics fetched successfully",
      data: stats,
    });
  } catch (error) {
    console.error("Get Institute Notification Stats Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch notification statistics",
    });
  }
};

// Get all notifications
export const getInstituteNotifications = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;

    const result = await getInstituteNotificationsService(
      instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Notifications fetched successfully",
      data: result.notifications,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Get Institute Notifications Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch notifications",
    });
  }
};

// Get notification details
export const getInstituteNotificationById = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    const notificationId = Number(req.params.id);

    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await getInstituteNotificationByIdService(
      instituteId,
      notificationId,
    );

    return res.status(200).json({
      success: true,
      message: "Notification fetched successfully",
      data: notification,
    });
  } catch (error) {
    console.error("Get Institute Notification Error:", error);

    return res
      .status(error.message === "Notification not found" ? 404 : 500)
      .json({
        success: false,
        message: error.message || "Failed to fetch notification",
      });
  }
};

// Mark notification as read
export const markInstituteNotificationRead = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    const notificationId = Number(req.params.id);

    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    await markInstituteNotificationReadService(instituteId, notificationId);

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
    });
  } catch (error) {
    console.error("Mark Notification Read Error:", error);

    return res
      .status(error.message === "Notification not found" ? 404 : 500)
      .json({
        success: false,
        message: error.message || "Failed to mark notification as read",
      });
  }
};

// Mark all notifications as read
export const markAllInstituteNotificationsRead = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;

    const result = await markAllInstituteNotificationsReadService(instituteId);

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      data: result,
    });
  } catch (error) {
    console.error("Mark All Notifications Read Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to mark all notifications as read",
    });
  }
};

// Mark notification as unread
export const markInstituteNotificationUnread = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    const notificationId = Number(req.params.id);

    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    await markInstituteNotificationUnreadService(instituteId, notificationId);

    return res.status(200).json({
      success: true,
      message: "Notification marked as unread",
    });
  } catch (error) {
    console.error("Mark Notification Unread Error:", error);

    return res
      .status(error.message === "Notification not found" ? 404 : 500)
      .json({
        success: false,
        message: error.message || "Failed to mark notification as unread",
      });
  }
};
