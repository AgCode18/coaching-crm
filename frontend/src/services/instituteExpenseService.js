import api from "@/lib/api";

const instituteExpenseService = {
  // Create expense category
  createCategory: async (data) => {
    const response = await api.post("/institute/expenses/categories", data);

    return response.data;
  },

  // Get all expense categories
  getCategories: async (params = {}) => {
    const response = await api.get("/institute/expenses/categories", {
      params,
    });

    return response.data;
  },

  // Update expense category
  updateCategory: async (id, data) => {
    const response = await api.patch(
      `/institute/expenses/categories/${id}`,
      data,
    );

    return response.data;
  },

  // Create a new expense
  createExpense: async (data) => {
    const response = await api.post("/institute/expenses", data);

    return response.data;
  },

  // Get expenses with search, filters and pagination
  getExpenses: async (params = {}) => {
    const response = await api.get("/institute/expenses", { params });

    return response.data;
  },

  // Get expense details by ID
  getExpenseById: async (id) => {
    const response = await api.get(`/institute/expenses/${id}`);

    return response.data;
  },

  // Update expense
  updateExpense: async (id, data) => {
    const response = await api.patch(`/institute/expenses/${id}`, data);

    return response.data;
  },

  // Delete expense
  deleteExpense: async (id) => {
    const response = await api.delete(`/institute/expenses/${id}`);

    return response.data;
  },

  // Get expense summary
  getExpenseSummary: async (params = {}) => {
    const response = await api.get("/institute/expenses/summary", { params });

    return response.data;
  },
};

export default instituteExpenseService;
