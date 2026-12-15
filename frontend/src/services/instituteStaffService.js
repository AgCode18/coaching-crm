import api from "@/lib/api";

const instituteStaffService = {
  // Get all staff members
  getStaff: async (params = {}) => {
    const response = await api.get("/institute/staff", {
      params,
    });

    return response.data;
  },

  // Get staff details
  getStaffById: async (id) => {
    const response = await api.get(`/institute/staff/${id}`);

    return response.data;
  },

  // Create new staff member
  createStaff: async (data) => {
    const response = await api.post("/institute/staff", data);

    return response.data;
  },

  // Update staff details
  updateStaff: async (id, data) => {
    const response = await api.patch(`/institute/staff/${id}`, data);

    return response.data;
  },

  // Activate / deactivate staff
  updateStaffStatus: async (id, isActive) => {
    const response = await api.patch(`/institute/staff/${id}/status`, {
      isActive,
    });

    return response.data;
  },
};

export default instituteStaffService;
