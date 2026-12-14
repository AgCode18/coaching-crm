
"use client";

import { SuperAdminAuthProvider } from "@/context/SuperAdminAuthContext";
import { Toaster } from "react-hot-toast";

export default function Providers({ children }) {
  return (
    <SuperAdminAuthProvider>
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
    </SuperAdminAuthProvider>
  );
}
