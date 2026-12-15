
import {
  getInstituteDashboardOverviewService,
  getInstituteMonthlyRevenueService,
  getInstituteRecentActivitiesService,
} from "../services/instituteDashboard.service.js";

// Get Dashboard Overview
export const getInstituteDashboardOverview = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const dashboard =
      await getInstituteDashboardOverviewService(instituteId);

    return res.status(200).json({
      success: true,
      message: "Institute dashboard fetched successfully",
      data: dashboard,
    });
  } catch (error) {
    next(error);
  }
};

// Get Monthly Revenue
export const getInstituteMonthlyRevenue = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const year = req.query.year || new Date().getFullYear();

    const revenue =
      await getInstituteMonthlyRevenueService(
        instituteId,
        year
      );

    return res.status(200).json({
      success: true,
      message: "Monthly revenue fetched successfully",
      data: revenue,
    });
  } catch (error) {
    next(error);
  }
};

// Get Recent Activities
export const getInstituteRecentActivities = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const limit = req.query.limit || 10;

    const activities =
      await getInstituteRecentActivitiesService(
        instituteId,
        limit
      );

    return res.status(200).json({
      success: true,
      message: "Recent activities fetched successfully",
      data: activities,
    });
  } catch (error) {
    next(error);
  }
};
