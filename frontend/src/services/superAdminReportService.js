
import api from "@/lib/api";

const BASE_URL = "/super-admin/reports";

export const getReportOverview = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/overview`, { params });
  return response.data;
};

export const getInstituteReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/institutes`, { params });
  return response.data;
};

export const getSubscriptionReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/subscriptions`, { params });
  return response.data;
};

export const getPaymentReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/payments`, { params });
  return response.data;
};

export const getUserReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/users`, { params });
  return response.data;
};

export const getAuditLogReport = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/audit-logs`, { params });
  return response.data;
};

export const exportReport = async (type, params = {}) => {
  const response = await api.get(`${BASE_URL}/export/${type}`, {
    params,
    responseType: "blob",
  });

  return response.data;
};
