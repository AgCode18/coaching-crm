
import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5100/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the correct token based on the API endpoint
api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const url = config.url || "";

      const isSuperAdminRequest = url.includes("/super-admin/");

      const token = isSuperAdminRequest
        ? localStorage.getItem("superAdminToken")
        : localStorage.getItem("instituteToken");

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Handle expired sessions separately
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== "undefined" && error.response?.status === 401) {
      const url = error.config?.url || "";

      const isSuperAdminRequest = url.includes("/super-admin/");
      const isLoginRequest =
        url.includes("/login") || url.includes("/auth/login");

      if (!isLoginRequest) {
        if (isSuperAdminRequest) {
          localStorage.removeItem("superAdminToken");
          localStorage.removeItem("superAdmin");

          if (
            window.location.pathname.startsWith("/super-admin") &&
            !window.location.pathname.includes("/super-admin/login")
          ) {
            window.location.href = "/super-admin/login";
          }
        } else {
          localStorage.removeItem("instituteToken");
          localStorage.removeItem("instituteUser");

          if (
            window.location.pathname.startsWith("/institute") &&
            !window.location.pathname.includes("/institute/login")
          ) {
            window.location.href = "/institute/login";
          }
        }
      }
    }

    return Promise.reject(error);
  },
);

export default api;
