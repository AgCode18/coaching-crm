import api from "@/lib/api";

const instituteReportService = {
  // Overall institute report
  getOverviewReport: async (params = {}) => {
    const response = await api.get("/institute/reports/overview", { params });

    return response.data;
  },

  // Student report
  getStudentReport: async (params = {}) => {
    const response = await api.get("/institute/reports/students", { params });

    return response.data;
  },

  // Attendance report
  getAttendanceReport: async (params = {}) => {
    const response = await api.get("/institute/reports/attendance", { params });

    return response.data;
  },

  // Fee collection and pending fee report
  getFeeReport: async (params = {}) => {
    const response = await api.get("/institute/reports/fees", { params });

    return response.data;
  },

  // Expense report
  getExpenseReport: async (params = {}) => {
    const response = await api.get("/institute/reports/expenses", { params });

    return response.data;
  },

  // Monthly financial report
  getMonthlyFinancialReport: async (params = {}) => {
    const response = await api.get("/institute/reports/monthly-financial", {
      params,
    });

    return response.data;
  },
};

export default instituteReportService;
