import api from "@/lib/api";

const BASE_URL = "/institute/support-tickets";

const instituteSupportTicketService = {
    // Get all support tickets
    getTickets: async (params = {}) => {
        const response = await api.get(BASE_URL, {
            params,
        });

        return response.data;
    },

    // Get support ticket statistics
    getStats: async () => {
        const response = await api.get(`${BASE_URL}/stats`);

        return response.data;
    },

    // Create a support ticket
    createTicket: async (data) => {
        const response = await api.post(BASE_URL, data);

        return response.data;
    },

    // Get ticket by ID
    getTicketById: async (id) => {
        const response = await api.get(`${BASE_URL}/${id}`);

        return response.data;
    },
};

export default instituteSupportTicketService;