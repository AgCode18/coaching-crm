import api from "@/lib/api";

const instituteCourseService = {
  // Create a new course
  createCourse: async (data) => {
    const response = await api.post("/institute/courses", data);
    return response.data;
  },

  // Get all courses with search, filters and pagination
  getCourses: async (params = {}) => {
    const response = await api.get("/institute/courses", {
      params,
    });
    return response.data;
  },

  // Get course details by ID
  getCourseById: async (id) => {
    const response = await api.get(`/institute/courses/${id}`);
    return response.data;
  },

  // Update course information
  updateCourse: async (id, data) => {
    const response = await api.patch(`/institute/courses/${id}`, data);
    return response.data;
  },

  // Activate or deactivate a course
  updateCourseStatus: async (id, isActive) => {
    const response = await api.patch(`/institute/courses/${id}/status`, {
      isActive,
    });
    return response.data;
  },
};

export default instituteCourseService;
