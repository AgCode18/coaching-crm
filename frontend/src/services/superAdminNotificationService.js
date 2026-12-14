
import api from "@/lib/api";

const BASE_URL = "/super-admin/notifications";

export const getNotifications = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getNotificationStats = async () => {
  const response = await api.get(`${BASE_URL}/stats`);
  return response.data;
};

export const getNotificationById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createNotification = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateNotificationStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    isActive,
  });
  return response.data;
};

export const deleteNotification = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};

export const getActiveInstitutes = async () => {
  const response = await api.get("/super-admin/institutes", {
    params: {
      status: "ACTIVE",
      limit: 100,
      page: 1,
    },
  });

  return response.data;
};
