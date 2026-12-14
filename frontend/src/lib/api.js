import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5100/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach token to every protected API request
api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("superAdminToken");

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Handle expired or revoked sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== "undefined" && error.response?.status === 401) {
      const isLoginRequest = error.config?.url?.includes(
        "/super-admin/auth/login",
      );

      if (!isLoginRequest) {
        localStorage.removeItem("superAdminToken");
        localStorage.removeItem("superAdmin");

        if (!window.location.pathname.includes("/super-admin/login")) {
          window.location.href = "/super-admin/login";
        }
      }
    }

    return Promise.reject(error);
  },
);

export default api;
