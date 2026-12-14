"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  Menu,
  LogOut,
  ChevronDown,
  UserRound,
  ShieldCheck,
} from "lucide-react";

const pageTitles = {
  "/super-admin/dashboard": "Dashboard",
  "/super-admin/institutes": "Institute Management",
  "/super-admin/plans": "Plan Management",
  "/super-admin/subscriptions": "Subscription Management",
  "/super-admin/subscription-payments": "Subscription Payments",
  "/super-admin/reports": "Reports & Analytics",
  "/super-admin/audit-logs": "Audit Logs",
  "/super-admin/notifications": "Notifications",
  "/super-admin/support-tickets": "Support Tickets",
  "/super-admin/platform-settings": "Platform Settings",
  "/super-admin/security": "Security & Sessions",
  "/super-admin/profile": "My Profile",
};

export default function SuperAdminHeader({ admin, onMenuClick, onLogout }) {
  const pathname = usePathname();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const pageTitle =
    pageTitles[pathname] ||
    (pathname.startsWith("/super-admin/institutes/")
      ? "Institute Details"
      : "Super Admin");

  const initials = admin?.name
    ? admin.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    : "SA";

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      {/* Left section */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={23} />
        </button>

        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
            {pageTitle}
          </h2>

          <p className="mt-0.5 hidden text-xs text-slate-500 sm:block">
            Welcome to your platform administration panel.
          </p>
        </div>
      </div>

      {/* Right section */}
      <div className="relative flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 sm:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-semibold text-emerald-700">
            System Active
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((previous) => !previous)}
            className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-100 sm:gap-3 sm:px-2"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-sm font-bold text-indigo-700">
              {initials}
            </div>

            <div className="hidden text-left sm:block">
              <p className="max-w-[150px] truncate text-sm font-semibold text-slate-800">
                {admin?.name || "Super Admin"}
              </p>
              <p className="max-w-[150px] truncate text-[11px] text-slate-500">
                {admin?.email || "Administrator"}
              </p>
            </div>

            <ChevronDown size={16} className="hidden text-slate-400 sm:block" />
          </button>

          {profileMenuOpen && (
            <>
              <button
                type="button"
                aria-label="Close profile menu"
                onClick={() => setProfileMenuOpen(false)}
                className="fixed inset-0 z-40 cursor-default"
              />

              <div className="absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                <div className="border-b border-slate-100 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 font-bold text-indigo-700">
                      {initials}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {admin?.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {admin?.email}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-2">
                  <a
                    href="/super-admin/profile"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-indigo-600"
                  >
                    <UserRound size={17} />
                    My Profile
                  </a>

                  <div className="my-1 border-t border-slate-100" />

                  <div className="flex items-center gap-3 px-3 py-2 text-xs text-slate-500">
                    <ShieldCheck size={16} />
                    Super Admin Account
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut size={17} />
                    Sign Out
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
