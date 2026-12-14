import {
  createNotificationService,
  getAllNotificationsService,
  getNotificationByIdService,
  updateNotificationStatusService,
  deleteNotificationService,
  getNotificationStatsService,
} from "../services/superAdminNotification.service.js";

const handleError = (res, error) => {
  console.error("Super Admin Notification Error:", error);

  const validationErrors = [
    "Invalid ID.",
    "Invalid notification type.",
    "Invalid notification priority.",
    "Invalid notification target.",
    "Title must be between 3 and 200 characters.",
    "Message is required and cannot exceed 10000 characters.",
    "Expiry date must be a valid future date.",
    "No eligible institutes found.",
    "isActive must be a boolean.",
  ];

  if (
    validationErrors.includes(error.message) ||
    error.message.includes("Invalid")
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (
    error.message === "Notification not found." ||
    error.message === "Institute not found."
  ) {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Notification not found.",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Something went wrong while processing notifications.",
  });
};

// Create
export const createNotification = async (req, res) => {
  try {
    const notification = await createNotificationService(
      req.body,
      req.superAdmin.id,
    );

    return res.status(201).json({
      success: true,
      message: "Notification sent successfully.",
      data: notification,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// List
export const getAllNotifications = async (req, res) => {
  try {
    const result = await getAllNotificationsService(req.query);

    return res.status(200).json({
      success: true,
      data: result.notifications,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Details
export const getNotificationById = async (req, res) => {
  try {
    const notification = await getNotificationByIdService(req.params.id);

    return res.status(200).json({
      success: true,
      data: notification,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Status
export const updateNotificationStatus = async (req, res) => {
  try {
    const notification = await updateNotificationStatusService(
      req.params.id,
      req.body.isActive,
      req.superAdmin.id,
    );

    return res.status(200).json({
      success: true,
      message: "Notification status updated successfully.",
      data: notification,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Delete
export const deleteNotification = async (req, res) => {
  try {
    const result = await deleteNotificationService(
      req.params.id,
      req.superAdmin.id,
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Stats
export const getNotificationStats = async (req, res) => {
  try {
    const stats = await getNotificationStatsService();

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
