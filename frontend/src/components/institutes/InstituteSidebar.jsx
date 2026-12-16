"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    BarChart3,
    Layers,
    Users,
    BookOpen,
    UserCheck,
    ClipboardCheck,
    IndianRupee,
    Receipt,
    Wallet,
    FileBarChart2,
    Bell,
    LifeBuoy,
    CreditCard,
    Settings,
    User,
    ChevronDown,
    ChevronLeft,
    Menu,
    X,
    Sparkles,
    LogOut,
} from "lucide-react";

const SECTIONS = [
    {
        title: "Overview",
        items: [
            { label: "Dashboard", href: "/institute/dashboard", icon: LayoutDashboard },
            { label: "Analytics", href: "/institute/reports", icon: BarChart3 },
            { label: "Batches", href: "/institute/batches", icon: Layers },
        ],
    },
    {
        title: "Academics",
        items: [
            { label: "Students", href: "/institute/students", icon: Users, badge: "12" },
            { label: "Courses", href: "/institute/courses", icon: BookOpen },
            { label: "Staff", href: "/institute/staff", icon: UserCheck },
            {
                label: "Attendance",
                icon: ClipboardCheck,
                children: [
                    { label: "Mark Attendance", href: "/institute/attendance" },
                    { label: "History", href: "/institute/attendance/history" },
                    { label: "Summary", href: "/institute/attendance/summary" },
                ],
            },
        ],
    },
    {
        title: "Finance",
        items: [
            { label: "Fees", href: "/institute/fees", icon: IndianRupee },
            { label: "Fee Payments", href: "/institute/fee-payments", icon: Receipt },
            { label: "Expenses", href: "/institute/expenses", icon: Wallet },
            { label: "Reports", href: "/institute/reports", icon: FileBarChart2 },
        ],
    },
    {
        title: "Apps",
        items: [
            { label: "Notifications", href: "/institute/notifications", icon: Bell, dot: true },
            { label: "Support Tickets", href: "/institute/support-tickets", icon: LifeBuoy },
            { label: "Subscription", href: "/institute/subscription", icon: CreditCard },
            { label: "Settings", href: "/institute/settings", icon: Settings },
        ],
    },
];

export default function InstituteSidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
    const pathname = usePathname();
    const [attendanceOpen, setAttendanceOpen] = useState(
        pathname.startsWith("/institute/attendance")
    );

    const isActive = (href) =>
        pathname === href || (href !== "/institute" && pathname.startsWith(`${href}/`));

    return (
        <>
            {/* Mobile Backdrop */}
            {mobileOpen && (
                <div
                    onClick={onCloseMobile}
                    className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/70 bg-white transition-all duration-300 lg:static ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
                    } ${collapsed ? "w-[76px]" : "w-[248px]"}`}
            >
                {/* Brand Header */}
                <div className="flex h-[68px] items-center justify-between px-4">
                    <Link
                        href="/institute/dashboard"
                        onClick={onCloseMobile}
                        className="flex items-center gap-3 overflow-hidden"
                    >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3b82f6] via-[#6366f1] to-[#8b5cf6] text-white shadow-md shadow-indigo-200">
                            <Sparkles size={18} />
                        </div>
                        {!collapsed && (
                            <div className="leading-tight">
                                <p className="text-[15px] font-extrabold tracking-tight text-slate-900">
                                    Flux
                                </p>
                                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
                                    Dashboard
                                </p>
                            </div>
                        )}
                    </Link>

                    <button
                        onClick={onCloseMobile}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Collapse toggle button on edge */}
                <button
                    type="button"
                    onClick={onToggleCollapse}
                    className="absolute -right-3 top-[54px] hidden h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:text-indigo-600 lg:flex"
                    aria-label="Toggle sidebar"
                >
                    <ChevronLeft
                        size={13}
                        className={`transition-transform ${collapsed ? "rotate-180" : ""}`}
                    />
                </button>

                {/* Nav Sections */}
                <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
                    {SECTIONS.map((section) => (
                        <div key={section.title}>
                            {!collapsed && (
                                <div className="mb-2 flex items-center justify-between px-3">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                                        {section.title}
                                    </p>
                                    <ChevronDown size={12} className="text-slate-300" />
                                </div>
                            )}

                            <nav className="space-y-1">
                                {section.items.map((item) => {
                                    const Icon = item.icon;

                                    if (item.children) {
                                        const parentActive = pathname.startsWith("/institute/attendance");
                                        return (
                                            <div key={item.label}>
                                                <button
                                                    type="button"
                                                    onClick={() => setAttendanceOpen((p) => !p)}
                                                    className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${parentActive
                                                            ? "bg-[#f1efff] text-[#4f46e5]"
                                                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                                        }`}
                                                >
                                                    {parentActive && (
                                                        <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#4f46e5]" />
                                                    )}
                                                    <Icon
                                                        size={17}
                                                        className={parentActive ? "text-[#4f46e5]" : "text-slate-400"}
                                                    />
                                                    {!collapsed && (
                                                        <>
                                                            <span className="flex-1 text-left">{item.label}</span>
                                                            <ChevronDown
                                                                size={14}
                                                                className={`text-slate-400 transition-transform ${attendanceOpen ? "rotate-180" : ""
                                                                    }`}
                                                            />
                                                        </>
                                                    )}
                                                </button>

                                                {!collapsed && attendanceOpen && (
                                                    <div className="mt-1 ml-7 space-y-1 border-l border-indigo-100 pl-3">
                                                        {item.children.map((sub) => {
                                                            const active = pathname === sub.href;
                                                            return (
                                                                <Link
                                                                    key={sub.href}
                                                                    href={sub.href}
                                                                    onClick={onCloseMobile}
                                                                    className={`block rounded-lg px-3 py-1.5 text-xs font-semibold transition ${active
                                                                            ? "bg-[#4f46e5] text-white shadow-sm shadow-indigo-200"
                                                                            : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                                                                        }`}
                                                                >
                                                                    {sub.label}
                                                                </Link>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    }

                                    const active = isActive(item.href);

                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={onCloseMobile}
                                            title={collapsed ? item.label : undefined}
                                            className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${active
                                                    ? "bg-[#f1efff] text-[#4f46e5]"
                                                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                                }`}
                                        >
                                            {active && (
                                                <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#4f46e5]" />
                                            )}

                                            <Icon
                                                size={17}
                                                className={active ? "text-[#4f46e5]" : "text-slate-400"}
                                            />

                                            {!collapsed && (
                                                <span className="flex-1 truncate">{item.label}</span>
                                            )}

                                            {!collapsed && item.badge && (
                                                <span className="rounded-full bg-[#4f46e5] px-2 py-0.5 text-[10px] font-bold text-white">
                                                    {item.badge}
                                                </span>
                                            )}

                                            {!collapsed && item.dot && (
                                                <span className="h-2 w-2 rounded-full bg-rose-500" />
                                            )}
                                        </Link>
                                    );
                                })}
                            </nav>
                        </div>
                    ))}
                </div>

                {/* Footer User Card */}
                <div className="border-t border-slate-100 p-3">
                    <div
                        className={`flex items-center gap-3 rounded-xl bg-slate-50/80 p-2.5 ${collapsed ? "justify-center" : ""
                            }`}
                    >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white">
                            AS
                        </div>
                        {!collapsed && (
                            <>
                                <div className="min-w-0 flex-1 leading-tight">
                                    <p className="truncate text-xs font-bold text-slate-800">
                                        Aigars S.
                                    </p>
                                    <p className="text-[10px] font-medium text-slate-400">Admin</p>
                                </div>
                                <Link
                                    href="/logout"
                                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-rose-500"
                                >
                                    <LogOut size={15} />
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </aside>
        </>
    );
}