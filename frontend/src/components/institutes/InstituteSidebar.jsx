"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Users,
    Layers,
    BookOpen,
    UserCheck,
    CalendarCheck,
    IndianRupee,
    Receipt,
    Wallet,
    BarChart3,
    Bell,
    LifeBuoy,
    CreditCard,
    Settings,
    User,
    ChevronDown,
    Menu,
    X,
    GraduationCap,
    Sparkles,
} from "lucide-react";

const NAV_ITEMS = [
    {
        title: "Overview",
        items: [
            { label: "Dashboard", href: "/institute/dashboard", icon: LayoutDashboard },
        ],
    },
    {
        title: "Academics",
        items: [
            { label: "Students", href: "/institute/students", icon: Users },
            { label: "Batches", href: "/institute/batches", icon: Layers },
            { label: "Courses", href: "/institute/courses", icon: BookOpen },
            { label: "Staff", href: "/institute/staff", icon: UserCheck },
            {
                label: "Attendance",
                icon: CalendarCheck,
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
            { label: "Fees Structure", href: "/institute/fees", icon: IndianRupee },
            { label: "Fee Payments", href: "/institute/fee-payments", icon: Receipt },
            { label: "Expenses", href: "/institute/expenses", icon: Wallet },
            { label: "Reports", href: "/institute/reports", icon: BarChart3 },
        ],
    },
    {
        title: "Management",
        items: [
            { label: "Notifications", href: "/institute/notifications", icon: Bell },
            { label: "Support Tickets", href: "/institute/support-tickets", icon: LifeBuoy },
            { label: "Subscription", href: "/institute/subscription", icon: CreditCard },
        ],
    },
    {
        title: "Account",
        items: [
            { label: "Profile", href: "/institute/profile", icon: User },
            { label: "Settings", href: "/institute/settings", icon: Settings },
        ],
    },
];

export default function InstituteSidebar() {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [attendanceOpen, setAttendanceOpen] = useState(
        pathname.startsWith("/institute/attendance")
    );

    const isActive = (href) =>
        pathname === href || (href !== "/institute" && pathname.startsWith(`${href}/`));

    return (
        <>
            {/* Mobile Top Bar */}
            <div className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur-md lg:hidden">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-200">
                        <GraduationCap size={20} />
                    </div>
                    <span className="text-base font-bold text-slate-900">CoachPro</span>
                </div>

                <button
                    onClick={() => setMobileOpen(true)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                >
                    <Menu size={20} />
                </button>
            </div>

            {/* Backdrop */}
            {mobileOpen && (
                <div
                    onClick={() => setMobileOpen(false)}
                    className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200/80 bg-white transition-transform duration-300 lg:static lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
            >
                {/* Brand Header */}
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5">
                    <Link
                        href="/institute/dashboard"
                        className="flex items-center gap-3"
                        onClick={() => setMobileOpen(false)}
                    >
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-200">
                            <GraduationCap size={24} />
                        </div>
                        <div>
                            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                                CoachPro
                            </h2>
                            <p className="text-[11px] font-medium text-indigo-600">
                                Institute Portal
                            </p>
                        </div>
                    </Link>

                    <button
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Navigation */}
                <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
                    {NAV_ITEMS.map((section) => (
                        <div key={section.title}>
                            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {section.title}
                            </p>

                            <nav className="space-y-1">
                                {section.items.map((item) => {
                                    const Icon = item.icon;

                                    // Collapsible Attendance Menu
                                    if (item.children) {
                                        const parentActive = pathname.startsWith("/institute/attendance");

                                        return (
                                            <div key={item.label}>
                                                <button
                                                    type="button"
                                                    onClick={() => setAttendanceOpen((prev) => !prev)}
                                                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${parentActive
                                                            ? "bg-indigo-50 text-indigo-700"
                                                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                                        }`}
                                                >
                                                    <span className="flex items-center gap-3">
                                                        <Icon
                                                            size={18}
                                                            className={parentActive ? "text-indigo-600" : "text-slate-400"}
                                                        />
                                                        {item.label}
                                                    </span>
                                                    <ChevronDown
                                                        size={16}
                                                        className={`transition-transform ${attendanceOpen ? "rotate-180" : ""
                                                            }`}
                                                    />
                                                </button>

                                                {attendanceOpen && (
                                                    <div className="mt-1 ml-6 space-y-1 border-l-2 border-indigo-100 pl-3">
                                                        {item.children.map((sub) => {
                                                            const active = pathname === sub.href;

                                                            return (
                                                                <Link
                                                                    key={sub.href}
                                                                    href={sub.href}
                                                                    onClick={() => setMobileOpen(false)}
                                                                    className={`block rounded-lg px-3 py-2 text-xs font-semibold transition ${active
                                                                            ? "bg-indigo-600 text-white shadow-sm shadow-indigo-200"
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

                                    // Standard Menu Item
                                    const active = isActive(item.href);

                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={() => setMobileOpen(false)}
                                            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active
                                                    ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-200"
                                                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                                }`}
                                        >
                                            <Icon
                                                size={18}
                                                className={active ? "text-white" : "text-slate-400"}
                                            />
                                            {item.label}
                                        </Link>
                                    );
                                })}
                            </nav>
                        </div>
                    ))}
                </div>

                {/* Footer Upgrade Card */}
                <div className="border-t border-slate-100 p-4">
                    <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 p-4 text-white shadow-lg shadow-indigo-200">
                        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-100">
                            <Sparkles size={14} />
                            Pro Tip
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-indigo-50">
                            Mark attendance daily to auto-generate student performance reports.
                        </p>
                    </div>
                </div>
            </aside>
        </>
    );
}