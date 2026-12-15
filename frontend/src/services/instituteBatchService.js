import api from "@/lib/api";

const instituteBatchService = {
  // Create a new batch
  createBatch: async (data) => {
    const response = await api.post("/institute/batches", data);
    return response.data;
  },

  // Get all batches with search, filters and pagination
  getBatches: async (params = {}) => {
    const response = await api.get("/institute/batches", {
      params,
    });
    return response.data;
  },

  // Get single batch details
  getBatchById: async (id) => {
    const response = await api.get(`/institute/batches/${id}`);
    return response.data;
  },

  // Update batch details
  updateBatch: async (id, data) => {
    const response = await api.patch(`/institute/batches/${id}`, data);
    return response.data;
  },

  // Activate or deactivate batch
  updateBatchStatus: async (id, isActive) => {
    const response = await api.patch(`/institute/batches/${id}/status`, {
      isActive,
    });
    return response.data;
  },
};

export default instituteBatchService;
