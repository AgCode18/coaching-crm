
import api from "@/lib/api";

const BASE_URL = "/super-admin/platform-settings";

export const getPlatformSettings = async () => {
  const response = await api.get(BASE_URL);
  return response.data;
};

export const getPlatformSettingsByCategory = async (category) => {
  const response = await api.get(`${BASE_URL}/category/${category}`);
  return response.data;
};

export const updatePlatformSetting = async (key, value) => {
  const response = await api.patch(`${BASE_URL}/${key}`, { value });
  return response.data;
};

export const getMaintenanceSettings = async () => {
  const response = await api.get(`${BASE_URL}/maintenance`);
  return response.data;
};

export const updateMaintenanceSettings = async (data) => {
  const response = await api.patch(`${BASE_URL}/maintenance`, data);
  return response.data;
};
