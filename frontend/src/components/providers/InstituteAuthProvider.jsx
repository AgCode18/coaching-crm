
"use client";

import { InstituteAuthProvider } from "@/context/InstituteAuthContext";

export default function InstituteProvider({ children }) {
    return (
        <InstituteAuthProvider>
            {children}
        </InstituteAuthProvider>
    );
}
