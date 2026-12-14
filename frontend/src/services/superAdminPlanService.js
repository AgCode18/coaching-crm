
import api from "@/lib/api";

const BASE_URL = "/super-admin/plans";

export const getPlans = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getPlanById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createPlan = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updatePlan = async (id, data) => {
  const response = await api.patch(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updatePlanStatus = async (id, isActive) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    isActive,
  });
  return response.data;
};
