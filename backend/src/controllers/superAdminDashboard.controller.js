import {
  getDashboardOverviewService,
  getMonthlyRevenueService,
  getRecentPaymentsService,
  getRecentInstitutesService,
  getRecentActivitiesService,
  getSuperAdminDashboardService,
} from "../services/superAdminDashboard.service.js";

// COMPLETE DASHBOARD
export const getSuperAdminDashboard = async (req, res) => {
  try {
    const dashboard = await getSuperAdminDashboardService();

    return res.status(200).json({
      success: true,
      message: "Dashboard data fetched successfully.",
      data: dashboard,
    });
  } catch (error) {
    console.error("Dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard data.",
    });
  }
};

// OVERVIEW CARDS
export const getDashboardOverview = async (req, res) => {
  try {
    const overview = await getDashboardOverviewService();

    return res.status(200).json({
      success: true,
      data: overview,
    });
  } catch (error) {
    console.error("Dashboard overview error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard overview.",
    });
  }
};

// MONTHLY REVENUE
export const getMonthlyRevenue = async (req, res) => {
  try {
    const revenue = await getMonthlyRevenueService();

    return res.status(200).json({
      success: true,
      data: revenue,
    });
  } catch (error) {
    console.error("Monthly revenue error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch monthly revenue.",
    });
  }
};

// RECENT PAYMENTS
export const getRecentPayments = async (req, res) => {
  try {
    const payments = await getRecentPaymentsService();

    return res.status(200).json({
      success: true,
      data: payments,
    });
  } catch (error) {
    console.error("Recent payments error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch recent payments.",
    });
  }
};

// RECENT INSTITUTES
export const getRecentInstitutes = async (req, res) => {
  try {
    const institutes = await getRecentInstitutesService();

    return res.status(200).json({
      success: true,
      data: institutes,
    });
  } catch (error) {
    console.error("Recent institutes error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch recent institutes.",
    });
  }
};

// RECENT ACTIVITIES
export const getRecentActivities = async (req, res) => {
  try {
    const activities = await getRecentActivitiesService();

    return res.status(200).json({
      success: true,
      data: activities,
    });
  } catch (error) {
    console.error("Recent activities error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch recent activities.",
    });
  }
};
