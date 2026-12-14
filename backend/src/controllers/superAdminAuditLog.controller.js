import {
  getAllAuditLogsService,
  getAuditLogByIdService,
  getAuditLogStatsService,
} from "../services/superAdminAuditLog.service.js";

const handleError = (res, error) => {
  console.error("Audit Log Controller Error:", error);

  if (
    error.message.includes("Invalid") ||
    error.message.includes("cannot be later")
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (error.message === "Audit log not found.") {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: "Something went wrong while processing audit logs.",
  });
};

// GET /api/super-admin/audit-logs
export const getAllAuditLogs = async (req, res) => {
  try {
    const result = await getAllAuditLogsService(req.query);

    return res.status(200).json({
      success: true,
      message: "Audit logs fetched successfully.",
      data: result.logs,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/super-admin/audit-logs/:id
export const getAuditLogById = async (req, res) => {
  try {
    const log = await getAuditLogByIdService(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Audit log details fetched successfully.",
      data: log,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/super-admin/audit-logs/stats
export const getAuditLogStats = async (req, res) => {
  try {
    const stats = await getAuditLogStatsService();

    return res.status(200).json({
      success: true,
      message: "Audit log statistics fetched successfully.",
      data: stats,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
