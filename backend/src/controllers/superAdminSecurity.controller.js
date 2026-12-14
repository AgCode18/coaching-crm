import {
  getSuperAdminSessionsService,
  revokeSuperAdminSessionService,
  revokeOtherSuperAdminSessionsService,
  revokeAllSuperAdminSessionsService,
  getSuperAdminLoginHistoryService,
  getSuperAdminSecurityOverviewService,
} from "../services/superAdminSecurity.service.js";

export const getSecurityOverview = async (req, res) => {
  try {
    const data = await getSuperAdminSecurityOverviewService();
    return res.status(200).json({
      success: true,
      message: "Security overview fetched successfully",
      data,
    });
  } catch (error) {
    console.error("Security overview error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch security overview",
    });
  }
};

export const getActiveSessions = async (req, res) => {
  try {
    const data = await getSuperAdminSessionsService(req.superAdmin.id);

    return res.status(200).json({
      success: true,
      message: "Active sessions fetched successfully",
      data,
    });
  } catch (error) {
    console.error("Get sessions error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch sessions",
    });
  }
};

export const revokeSession = async (req, res) => {
  try {
    await revokeSuperAdminSessionService(
      req.params.sessionId,
      req.superAdmin.id,
      req.sessionId,
    );

    return res.status(200).json({
      success: true,
      message: "Session revoked successfully",
    });
  } catch (error) {
    const status = error.message === "SESSION_NOT_FOUND" ? 404 : 400;

    return res.status(status).json({
      success: false,
      message:
        error.message === "CURRENT_SESSION_CANNOT_BE_REVOKED_HERE"
          ? "Use logout to end your current session"
          : error.message === "SESSION_NOT_FOUND"
            ? "Session not found"
            : "Unable to revoke session",
    });
  }
};

export const revokeOtherSessions = async (req, res) => {
  try {
    const result = await revokeOtherSuperAdminSessionsService(
      req.superAdmin.id,
      req.sessionId,
    );

    return res.status(200).json({
      success: true,
      message: "Other sessions revoked successfully",
      revokedCount: result.count,
    });
  } catch (error) {
    console.error("Revoke other sessions error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to revoke other sessions",
    });
  }
};

export const revokeAllSessions = async (req, res) => {
  try {
    const result = await revokeAllSuperAdminSessionsService(req.superAdmin.id);

    return res.status(200).json({
      success: true,
      message: "All sessions revoked. Please log in again.",
      revokedCount: result.count,
    });
  } catch (error) {
    console.error("Revoke all sessions error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to revoke sessions",
    });
  }
};

export const getLoginHistory = async (req, res) => {
  try {
    const data = await getSuperAdminLoginHistoryService(req.query);

    return res.status(200).json({
      success: true,
      message: "Login history fetched successfully",
      ...data,
    });
  } catch (error) {
    const isDateError = ["INVALID_DATE_FROM", "INVALID_DATE_TO"].includes(
      error.message,
    );

    return res.status(isDateError ? 400 : 500).json({
      success: false,
      message: isDateError
        ? "Invalid date filter"
        : "Unable to fetch login history",
    });
  }
};
