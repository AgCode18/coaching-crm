
import api from "@/lib/api";

const BASE_URL = "/super-admin/subscriptions";

export const getSubscriptions = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getSubscriptionById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createSubscription = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateSubscriptionStatus = async (id, status) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    status,
  });
  return response.data;
};

export const extendSubscription = async (id, days) => {
  const response = await api.patch(`${BASE_URL}/${id}/extend`, {
    days: Number(days),
  });
  return response.data;
};
