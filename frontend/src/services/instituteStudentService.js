import api from "@/lib/api";

const instituteStudentService = {
  // Create a new student
  createStudent: async (data) => {
    const response = await api.post("/institute/students", data);
    return response.data;
  },

  // Get all students with search, filters and pagination
  getStudents: async (params = {}) => {
    const response = await api.get("/institute/students", {
      params,
    });
    return response.data;
  },

  // Get student details by ID
  getStudentById: async (id) => {
    const response = await api.get(`/institute/students/${id}`);
    return response.data;
  },

  // Update student information
  updateStudent: async (id, data) => {
    const response = await api.patch(`/institute/students/${id}`, data);
    return response.data;
  },

  // Update student status
  updateStudentStatus: async (id, status) => {
    const response = await api.patch(`/institute/students/${id}/status`, {
      status,
    });
    return response.data;
  },
};

export default instituteStudentService;
