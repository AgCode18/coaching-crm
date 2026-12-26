"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Package,
  CreditCard,
  Receipt,
  FileBarChart,
  ClipboardList,
  Settings,
  UserRound,
  Bell,
  Headset,
  ShieldCheck,
  X,
  GraduationCap,
  ChevronRight,
} from "lucide-react";

const navigationGroups = [
  {
    title: "OVERVIEW",
    items: [
      {
        name: "Dashboard",
        href: "/super-admin/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      {
        name: "Institutes",
        href: "/super-admin/institutes",
        icon: Building2,
      },
      {
        name: "Subscription Plans",
        href: "/super-admin/plans",
        icon: Package,
      },
      
      {
        name: "Subscriptions",
        href: "/super-admin/subscriptions",
        icon: CreditCard,
      },
      {
        name: "Subscription Payments",
        href: "/super-admin/subscription-payments",
        icon: Receipt,
      },
    ],
  },
  {
    title: "PLATFORM",
    items: [
      {
        name: "Reports",
        href: "/super-admin/reports",
        icon: FileBarChart,
      },
      {
        name: "Audit Logs",
        href: "/super-admin/audit-logs",
        icon: ClipboardList,
      },
      {
        name: "Notifications",
        href: "/super-admin/notifications",
        icon: Bell,
      },
      {
        name: "Support Tickets",
        href: "/super-admin/support-tickets",
        icon: Headset,
      },
    ],
  },
  {
    title: "CONFIGURATION",
    items: [
      {
        name: "Platform Settings",
        href: "/super-admin/platform-settings",
        icon: Settings,
      },
      {
        name: "Security & Sessions",
        href: "/super-admin/security",
        icon: ShieldCheck,
      },
      {
        name: "My Profile",
        href: "/super-admin/profile",
        icon: UserRound,
      },
    ],
  },
];

export default function SuperAdminSidebar({ mobileOpen, onClose }) {
  const pathname = usePathname();

  const isActive = (href) => {
    if (href === "/super-admin/dashboard") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-slate-800 bg-[#111827] text-white transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/10 px-6">
          <Link
            href="/super-admin/dashboard"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600">
              <GraduationCap size={23} />
            </div>

            <div>
              <h1 className="text-base font-bold tracking-wide">
                Coaching CRM
              </h1>
              <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[1.5px] text-slate-400">
                Super Admin
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-6 sidebar-scrollbar-hidden">
          {navigationGroups.map((group) => (
            <div key={group.title}>
              <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.5px] text-slate-500">
                {group.title}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      className={`group flex items-center justify-between rounded-xl px-3 py-3 text-[13px] font-medium transition-all ${
                        active
                          ? "bg-indigo-600 text-white shadow-lg shadow-indigo-950/30"
                          : "text-slate-400 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          size={18}
                          className={
                            active
                              ? "text-white"
                              : "text-slate-500 group-hover:text-indigo-400"
                          }
                        />
                        {item.name}
                      </span>

                      {active && <ChevronRight size={15} />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar footer */}
        <div className="shrink-0 border-t border-white/10 p-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <ShieldCheck size={17} />
              </div>

              <div>
                <p className="text-xs font-semibold text-white">
                  Platform Secure
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  Admin access enabled
                </p>
              </div>
            </div>
          </div>

          <p className="mt-4 text-center text-[10px] text-slate-500">
            Coaching CRM © {new Date().getFullYear()}
          </p>
        </div>
      </aside>
    </>
  );
}
