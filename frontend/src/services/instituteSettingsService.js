import api from "@/lib/api";

const instituteSettingsService = {
  // Fetch all institute settings
  getSettings: async () => {
    const response = await api.get("/institute/settings");
    return response.data;
  },

  // Update general settings
  updateGeneralSettings: async (data) => {
    const response = await api.patch("/institute/settings/general", data);

    return response.data;
  },

  // Update attendance settings
  updateAttendanceSettings: async (data) => {
    const response = await api.patch("/institute/settings/attendance", data);

    return response.data;
  },

  // Update fee settings
  updateFeeSettings: async (data) => {
    const response = await api.patch("/institute/settings/fees", data);

    return response.data;
  },

  // Update notification settings
  updateNotificationSettings: async (data) => {
    const response = await api.patch("/institute/settings/notifications", data);

    return response.data;
  },

  // Reset a specific settings section
  resetSettings: async (section) => {
    const response = await api.post(`/institute/settings/${section}/reset`);

    return response.data;
  },
};

export default instituteSettingsService;
