import api from "@/lib/api";

const instituteSubscriptionService = {
  // Get current subscription and plan details
  getCurrentSubscription: async () => {
    const response = await api.get("/institute/subscription");

    return response.data;
  },

  // Get subscription history with pagination and filters
  getSubscriptionHistory: async (params = {}) => {
    const response = await api.get("/institute/subscription/history", {
      params,
    });

    return response.data;
  },

  // Check renewal eligibility
  getRenewalEligibility: async () => {
    const response = await api.get(
      "/institute/subscription/renewal-eligibility",
    );

    return response.data;
  },
};

export default instituteSubscriptionService;
