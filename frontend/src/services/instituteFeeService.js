import api from "@/lib/api";

const instituteFeeService = {
  // Create a new student fee
  createFee: async (data) => {
    const response = await api.post("/institute/fees", data);
    return response.data;
  },

  // Get all fees with search, filters and pagination
  getFees: async (params = {}) => {
    const response = await api.get("/institute/fees", {
      params,
    });

    return response.data;
  },

  // Get fee details by ID
  getFeeById: async (id) => {
    const response = await api.get(`/institute/fees/${id}`);
    return response.data;
  },

  // Update fee details
  updateFee: async (id, data) => {
    const response = await api.patch(`/institute/fees/${id}`, data);
    return response.data;
  },

  // Get complete fee history of a student
  getStudentFeeHistory: async (studentId) => {
    const response = await api.get(
      `/institute/fees/student/${studentId}/history`,
    );

    return response.data;
  },

  // Get overall fee collection and pending fee summary
  getFeeSummary: async (params = {}) => {
    const response = await api.get("/institute/fees/summary", {
      params,
    });

    return response.data;
  },
};

export default instituteFeeService;
