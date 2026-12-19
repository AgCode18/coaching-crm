
"use client";

import { SuperAdminAuthProvider } from "@/context/SuperAdminAuthContext";
import { InstituteAuthProvider } from "@/context/InstituteAuthContext";
import { Toaster } from "react-hot-toast";

export default function Providers({ children }) {
  return (
    <SuperAdminAuthProvider>
      <InstituteAuthProvider>
        {children}

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              borderRadius: "10px",
              background: "#1e293b",
              color: "#fff",
            },
          }}
        />
      </InstituteAuthProvider>
    </SuperAdminAuthProvider>
  );
}
