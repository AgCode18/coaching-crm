
import api from "@/lib/api";

const BASE_URL = "/super-admin/profile";

export const getSuperAdminProfile = async () => {
  const response = await api.get(BASE_URL);
  return response.data;
};

export const updateSuperAdminProfile = async (data) => {
  const response = await api.patch(BASE_URL, data);
  return response.data;
};

export const changeSuperAdminPassword = async (data) => {
  const response = await api.patch(`${BASE_URL}/change-password`, data);
  return response.data;
};
