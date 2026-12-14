
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "@/lib/api";

const SuperAdminAuthContext = createContext(null);

export const SuperAdminAuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Fetch logged-in Super Admin profile
  const fetchProfile = useCallback(async () => {
    const token = localStorage.getItem("superAdminToken");

    if (!token) {
      setAdmin(null);
      setIsAuthenticated(false);
      setLoading(false);
      return null;
    }

    try {
      const response = await api.get("/super-admin/auth/me");

      const adminData = response.data.admin;

      setAdmin(adminData);
      setIsAuthenticated(true);

      localStorage.setItem(
        "superAdmin",
        JSON.stringify(adminData)
      );

      return adminData;
    } catch (error) {
      setAdmin(null);
      setIsAuthenticated(false);

      localStorage.removeItem("superAdminToken");
      localStorage.removeItem("superAdmin");

      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Super Admin login
  const login = async (email, password) => {
    try {
      const response = await api.post("/super-admin/auth/login", {
        email,
        password,
      });

      const { token, admin: adminData } = response.data;

      localStorage.setItem("superAdminToken", token);
      localStorage.setItem(
        "superAdmin",
        JSON.stringify(adminData)
      );

      setAdmin(adminData);
      setIsAuthenticated(true);

      return {
        success: true,
        admin: adminData,
      };
    } catch (error) {
      return {
        success: false,
        message:
          error.response?.data?.message ||
          "Unable to login. Please try again.",
      };
    }
  };

  // Super Admin logout
  const logout = async () => {
    try {
      await api.post("/super-admin/auth/logout");
    } catch (error) {
      console.error("Logout API error:", error);
    } finally {
      localStorage.removeItem("superAdminToken");
      localStorage.removeItem("superAdmin");

      setAdmin(null);
      setIsAuthenticated(false);

      window.location.href = "/super-admin/login";
    }
  };

  // Load authentication on page refresh
  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return (
    <SuperAdminAuthContext.Provider
      value={{
        admin,
        loading,
        isAuthenticated,
        login,
        logout,
        fetchProfile,
      }}
    >
      {children}
    </SuperAdminAuthContext.Provider>
  );
};

export const useSuperAdminAuth = () => {
  const context = useContext(SuperAdminAuthContext);

  if (!context) {
    throw new Error(
      "useSuperAdminAuth must be used inside SuperAdminAuthProvider"
    );
  }

  return context;
};
