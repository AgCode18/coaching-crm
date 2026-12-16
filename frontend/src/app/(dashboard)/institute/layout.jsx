"use client";

import { useState } from "react";
import Link from "next/link";
import {
    Search,
    Plus,
    Moon,
    MessageCircle,
    Bell,
    Menu,
    ChevronDown,
} from "lucide-react";
import InstituteSidebar from "@/components/institutes/InstituteSidebar";



export default function InstituteLayout({ children }) {
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className="flex min-h-screen bg-[#f8f9fe] text-slate-900">
            <InstituteSidebar
                collapsed={collapsed}
                onToggleCollapse={() => setCollapsed((p) => !p)}
                mobileOpen={mobileOpen}
                onCloseMobile={() => setMobileOpen(false)}
            />

            <div className="flex min-w-0 flex-1 flex-col">
                {/* Topbar */}
                <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between gap-4 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur-md sm:px-6">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setMobileOpen(true)}
                            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
                        >
                            <Menu size={18} />
                        </button>

                        {/* Search Bar */}
                        <div className="relative hidden w-64 sm:block md:w-80">
                            <Search
                                size={15}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                                type="text"
                                placeholder="Search anything..."
                                className="w-full rounded-xl border border-slate-200/80 bg-slate-50/70 py-2 pl-9 pr-12 text-xs font-medium text-slate-700 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                            />
                            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
                                ⌘K
                            </kbd>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3">
                        <Link
                            href="/institute/attendance"
                            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#6366f1] via-[#5b5bf6] to-[#3b82f6] px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200 transition hover:opacity-95"
                        >
                            <Plus size={14} strokeWidth={2.5} />
                            <span className="hidden sm:inline">Mark Attendance</span>
                            <span className="sm:hidden">New</span>
                        </Link>

                        <button className="hidden h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 sm:flex">
                            <Moon size={17} />
                        </button>

                        <button className="hidden h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 sm:flex">
                            <MessageCircle size={17} />
                        </button>

                        <button className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100">
                            <Bell size={17} />
                            <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-rose-500" />
                        </button>

                        <div className="flex items-center gap-1.5 pl-1">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#3b82f6] to-[#6366f1] text-[11px] font-bold text-white shadow-sm">
                                AS
                            </div>
                            <ChevronDown size={13} className="hidden text-slate-400 sm:block" />
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className="flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
                    <div className="mx-auto max-w-[1280px]">{children}</div>
                </main>
            </div>
        </div>
    );
}