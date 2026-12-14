
import api from "@/lib/api";

const BASE_URL = "/super-admin/audit-logs";

export const getAuditLogs = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getAuditLogStats = async () => {
  const response = await api.get(`${BASE_URL}/stats`);
  return response.data;
};

export const getAuditLogById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};
