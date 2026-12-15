import api from "@/lib/api";

const instituteProfileService = {
  // Get institute profile
  getProfile: async () => {
    const response = await api.get("/institute/profile");
    return response.data;
  },

  // Update institute profile
  updateProfile: async (data) => {
    const response = await api.patch("/institute/profile", data);

    return response.data;
  },
};

export default instituteProfileService;
