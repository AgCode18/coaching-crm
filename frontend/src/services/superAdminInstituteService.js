import api from "@/lib/api";

const BASE_URL = "/super-admin/institutes";

export const getInstitutes = async (params = {}) => {
  const response = await api.get(BASE_URL, { params });
  return response.data;
};

export const getInstituteById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createInstitute = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateInstitute = async (id, data) => {
  const response = await api.patch(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const updateInstituteStatus = async (id, status) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    status,
  });

  return response.data;
};
