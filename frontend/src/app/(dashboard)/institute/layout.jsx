"use client";

import InstituteSidebar from "@/components/institutes/InstituteSidebar";


export default function InstituteLayout({ children }) {
    return (
        <div className="flex min-h-screen bg-slate-50/70 text-slate-900">
            <InstituteSidebar />

            <main className="flex-1 overflow-x-hidden">
                <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                    {children}
                </div>
            </main>
        </div>
    );
}