
"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";

import api from "@/lib/api";

const InstituteAuthContext = createContext(null);

export const InstituteAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [institute, setInstitute] = useState(null);
    const [subscription, setSubscription] = useState(null);
    const [access, setAccess] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    // Fetch logged-in Institute User profile
    const fetchProfile = useCallback(async () => {
        const token = localStorage.getItem("instituteToken");

        if (!token) {
            setUser(null);
            setInstitute(null);
            setSubscription(null);
            setAccess(null);
            setIsAuthenticated(false);
            setLoading(false);
            return null;
        }

        try {
            const response = await api.get("/institute/auth/me");
            const result = response.data.data;

            setUser(result.user);
            setInstitute(result.institute);
            setSubscription(result.subscription ?? null);
            setAccess(result.access ?? null);
            setIsAuthenticated(true);

            localStorage.setItem(
                "instituteUser",
                JSON.stringify(result.user),
            );

            return result;
        } catch (error) {
            setUser(null);
            setInstitute(null);
            setSubscription(null);
            setAccess(null);
            setIsAuthenticated(false);

            localStorage.removeItem("instituteToken");
            localStorage.removeItem("instituteUser");

            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    // Institute User login
    const login = async (email, password) => {
        try {
            const response = await api.post("/institute/auth/login", {
                email: email.trim(),
                password,
            });

            const result = response.data.data;

            localStorage.setItem("instituteToken", result.token);
            localStorage.setItem(
                "instituteUser",
                JSON.stringify(result.user),
            );

            setUser(result.user);
            setInstitute(result.institute);
            setSubscription(result.subscription ?? null);
            setAccess(result.access ?? null);
            setIsAuthenticated(true);

            return {
                success: true,
                user: result.user,
                institute: result.institute,
                subscription: result.subscription ?? null,
                access: result.access ?? null,
                mustChangePassword: result.user?.mustChangePassword ?? false,
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.response?.data?.message ||
                    "Unable to login. Please check your credentials.",
            };
        }
    };

    // Institute User logout
    const logout = async () => {
        try {
            await api.post("/institute/auth/logout");
        } catch (error) {
            console.error("Institute logout API error:", error);
        } finally {
            localStorage.removeItem("instituteToken");
            localStorage.removeItem("instituteUser");

            setUser(null);
            setInstitute(null);
            setSubscription(null);
            setAccess(null);
            setIsAuthenticated(false);

            window.location.href = "/institute/login";
        }
    };

    // Load authentication on page refresh
    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    return (
        <InstituteAuthContext.Provider
            value={{
                user,
                institute,
                subscription,
                access,
                loading,
                isAuthenticated,
                login,
                logout,
                fetchProfile,
            }}
        >
            {children}
        </InstituteAuthContext.Provider>
    );
};

export const useInstituteAuth = () => {
    const context = useContext(InstituteAuthContext);

    if (!context) {
        throw new Error(
            "useInstituteAuth must be used inside InstituteAuthProvider",
        );
    }

    return context;
};
