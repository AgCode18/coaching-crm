import api from "@/lib/api";

const BASE_URL = "/institute/students";

const instituteStudentService = {
  // Create a new student
  createStudent: async (data) => {
    const response = await api.post(BASE_URL, data);
    return response.data;
  },

  // Get all students
  getStudents: async (params = {}) => {
    const response = await api.get(BASE_URL, {
      params,
    });

    return response.data;
  },

  // Get student details by ID
  getStudentById: async (id) => {
    const response = await api.get(`${BASE_URL}/${id}`);

    return response.data;
  },

  // Update student information
  updateStudent: async (id, data) => {
    const response = await api.patch(
      `${BASE_URL}/${id}`,
      data
    );

    return response.data;
  },

  // Update student status
  updateStudentStatus: async (id, status) => {
    const response = await api.patch(
      `${BASE_URL}/${id}/status`,
      {
        status,
      }
    );

    return response.data;
  },

  // Delete student
  deleteStudent: async (id) => {
    const response = await api.delete(
      `${BASE_URL}/${id}`
    );

    return response.data;
  },
};

export default instituteStudentService;