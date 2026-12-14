
import api from "@/lib/api";

const BASE_URL = "/super-admin/security";

export const getSecurityOverview = async () => {
  const response = await api.get(`${BASE_URL}/overview`);
  return response.data;
};

export const getActiveSessions = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/sessions`, { params });
  return response.data;
};

export const revokeSession = async (sessionId) => {
  const response = await api.delete(`${BASE_URL}/sessions/${sessionId}`);
  return response.data;
};

export const revokeOtherSessions = async () => {
  const response = await api.delete(`${BASE_URL}/sessions/others`);
  return response.data;
};

export const revokeAllSessions = async () => {
  const response = await api.delete(`${BASE_URL}/sessions/all`);
  return response.data;
};

export const getLoginHistory = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/login-history`, { params });
  return response.data;
};

export const logoutSuperAdmin = async () => {
  const response = await api.post("/super-admin/auth/logout");
  return response.data;
};
