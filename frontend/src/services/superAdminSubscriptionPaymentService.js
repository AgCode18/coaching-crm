import api from "@/lib/api";

const BASE_URL = "/super-admin/subscription-payments";

export const getSubscriptionPayments = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getSubscriptionPaymentById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createSubscriptionPaymentOrder = async (data) => {
  const response = await api.post(`${BASE_URL}/create-order`, data);
  return response.data;
};

export const verifySubscriptionPayment = async (data) => {
  const response = await api.post(`${BASE_URL}/verify`, data);
  return response.data;
};

export const markSubscriptionPaymentFailed = async (data) => {
  const response = await api.post(`${BASE_URL}/failed`, data);
  return response.data;
};
