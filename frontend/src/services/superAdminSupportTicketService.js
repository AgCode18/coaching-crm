
import api from "@/lib/api";

const BASE_URL = "/super-admin/support-tickets";

export const getSupportTickets = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getSupportTicketStats = async () => {
  const response = await api.get(`${BASE_URL}/stats`);
  return response.data;
};

export const getSupportTicketById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const updateSupportTicketStatus = async (id, status) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, { status });
  return response.data;
};

export const updateSupportTicketPriority = async (id, priority) => {
  const response = await api.patch(`${BASE_URL}/${id}/priority`, { priority });
  return response.data;
};

export const assignSupportTicket = async (id, assignedToId) => {
  const response = await api.patch(`${BASE_URL}/${id}/assign`, {
    assignedToId,
  });
  return response.data;
};

export const replyToSupportTicket = async (id, data) => {
  const response = await api.post(`${BASE_URL}/${id}/replies`, data);
  return response.data;
};
