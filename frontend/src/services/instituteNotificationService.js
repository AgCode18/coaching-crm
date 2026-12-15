import api from "@/lib/api";

const instituteNotificationService = {
  // Get notification statistics / unread count
  getStats: async () => {
    const response = await api.get("/institute/notifications/stats");
    return response.data;
  },

  // Get notifications with search, filters and pagination
  getNotifications: async (params = {}) => {
    const response = await api.get("/institute/notifications", {
      params,
    });

    return response.data;
  },

  // Get notification details
  getNotificationById: async (id) => {
    const response = await api.get(`/institute/notifications/${id}`);
    return response.data;
  },

  // Mark single notification as read
  markAsRead: async (id) => {
    const response = await api.patch(`/institute/notifications/${id}/read`);

    return response.data;
  },

  // Mark all notifications as read
  markAllAsRead: async () => {
    const response = await api.patch("/institute/notifications/read-all");

    return response.data;
  },

  // Mark notification as unread
  markAsUnread: async (id) => {
    const response = await api.patch(`/institute/notifications/${id}/unread`);

    return response.data;
  },
};

export default instituteNotificationService;
