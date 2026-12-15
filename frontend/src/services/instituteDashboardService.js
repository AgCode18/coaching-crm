import api from "@/lib/api";

const instituteDashboardService = {
  // Get dashboard overview
  getOverview: async () => {
    const response = await api.get("/institute/dashboard");
    return response.data;
  },

  // Get monthly fee collection
  getMonthlyRevenue: async (params = {}) => {
    const response = await api.get("/institute/dashboard/monthly-revenue", {
      params,
    });

    return response.data;
  },

  // Get recent institute activities
  getRecentActivities: async (params = {}) => {
    const response = await api.get("/institute/dashboard/recent-activities", {
      params,
    });

    return response.data;
  },
};

export default instituteDashboardService;
