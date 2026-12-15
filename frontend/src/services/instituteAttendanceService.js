import api from "@/lib/api";

const instituteAttendanceService = {
  // Mark attendance for multiple students
  markAttendance: async (data) => {
    const response = await api.post("/institute/attendance", data);

    return response.data;
  },

  // Get attendance for a particular batch and date
  getBatchAttendance: async (batchId, date) => {
    const response = await api.get(`/institute/attendance/batch/${batchId}`, {
      params: { date },
    });

    return response.data;
  },

  // Get attendance history with filters and pagination
  getAttendanceHistory: async (params = {}) => {
    const response = await api.get("/institute/attendance", { params });

    return response.data;
  },

  // Update an attendance record
  updateAttendance: async (id, data) => {
    const response = await api.patch(`/institute/attendance/${id}`, data);

    return response.data;
  },

  // Get attendance summary
  getAttendanceSummary: async (params = {}) => {
    const response = await api.get("/institute/attendance/summary", { params });

    return response.data;
  },
};

export default instituteAttendanceService;
