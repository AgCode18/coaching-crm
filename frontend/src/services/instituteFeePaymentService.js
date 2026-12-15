import api from "@/lib/api";

const instituteFeePaymentService = {
  // Collect a student fee payment
  createPayment: async (data) => {
    const response = await api.post("/institute/fee-payments", data);

    return response.data;
  },

  // Get all payment records with filters and pagination
  getPayments: async (params = {}) => {
    const response = await api.get("/institute/fee-payments", { params });

    return response.data;
  },

  // Get payment details by ID
  getPaymentById: async (id) => {
    const response = await api.get(`/institute/fee-payments/${id}`);

    return response.data;
  },

  // Get payment history of a particular student
  getStudentPaymentHistory: async (studentId, params = {}) => {
    const response = await api.get(
      `/institute/fee-payments/student/${studentId}/history`,
      { params },
    );

    return response.data;
  },

  // Get payment collection summary
  getPaymentSummary: async (params = {}) => {
    const response = await api.get("/institute/fee-payments/summary", {
      params,
    });

    return response.data;
  },

  // Get payment receipt details
  getPaymentReceipt: async (paymentId) => {
    const response = await api.get(
      `/institute/fee-payments/${paymentId}/receipt`,
    );

    return response.data;
  },
};

export default instituteFeePaymentService;
