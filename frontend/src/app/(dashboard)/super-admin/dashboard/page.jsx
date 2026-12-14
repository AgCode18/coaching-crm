"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";

import {
  Building2,
  Users,
  CreditCard,
  Wallet,
  RefreshCw,
  ArrowUpRight,
  Loader2,
  AlertCircle,
} from "lucide-react";

import api from "@/lib/api";

import StatCard from "@/components/dashboard/StatCard";
import RevenueChart from "@/components/dashboard/RevenueChart";
import RecentPayments from "@/components/dashboard/RecentPayments";
import RecentInstitutes from "@/components/dashboard/RecentInstitutes";
import RecentActivities from "@/components/dashboard/RecentActivities";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const getPayload = (response) => {
  const body = response?.data;

  if (body?.data !== undefined) return body.data;

  return body || {};
};

const getList = (response) => {
  const payload = getPayload(response);

  if (Array.isArray(payload)) return payload;

  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.payments)) return payload.payments;
  if (Array.isArray(payload?.institutes)) return payload.institutes;
  if (Array.isArray(payload?.activities)) return payload.activities;
  if (Array.isArray(payload?.recentPayments)) return payload.recentPayments;
  if (Array.isArray(payload?.recentInstitutes)) return payload.recentInstitutes;
  if (Array.isArray(payload?.recentActivities)) return payload.recentActivities;
  if (Array.isArray(payload?.monthlyRevenue)) return payload.monthlyRevenue;

  return [];
};

const getValue = (object, keys, fallback = 0) => {
  for (const key of keys) {
    if (object?.[key] !== undefined && object?.[key] !== null) {
      return object[key];
    }
  }

  return fallback;
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-24 rounded-2xl bg-slate-200" />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-32 rounded-2xl bg-slate-200" />
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="h-[380px] rounded-2xl bg-slate-200 xl:col-span-2" />
        <div className="h-[380px] rounded-2xl bg-slate-200" />
      </div>

      <div className="h-80 rounded-2xl bg-slate-200" />
    </div>
  );
}

export default function SuperAdminDashboardPage() {
  const [dashboardData, setDashboardData] = useState(null);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [recentInstitutes, setRecentInstitutes] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const [
        overviewResponse,
        revenueResponse,
        paymentsResponse,
        institutesResponse,
        activitiesResponse,
      ] = await Promise.all([
        api.get("/super-admin/dashboard/overview"),
        api.get("/super-admin/dashboard/monthly-revenue"),
        api.get("/super-admin/dashboard/recent-payments"),
        api.get("/super-admin/dashboard/recent-institutes"),
        api.get("/super-admin/dashboard/recent-activities"),
      ]);

      const overview = getPayload(overviewResponse);

      setDashboardData(overview);
      setMonthlyRevenue(getList(revenueResponse));
      setRecentPayments(getList(paymentsResponse));
      setRecentInstitutes(getList(institutesResponse));
      setRecentActivities(getList(activitiesResponse));
    } catch (err) {
      console.error("Dashboard fetch error:", err);

      setError(
        err.response?.data?.message || "Unable to load dashboard information.",
      );

      if (showRefresh) {
        toast.error("Dashboard refresh failed.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error && !dashboardData) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-md rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
            <AlertCircle size={27} />
          </div>

          <h2 className="mt-5 text-lg font-bold text-slate-900">
            Dashboard unavailable
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">{error}</p>

          <button
            type="button"
            onClick={() => fetchDashboard()}
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Supports the overview structure returned by the dashboard API.
  const institutes = dashboardData?.institutes || {};
  const subscriptions = dashboardData?.subscriptions || {};
  const payments = dashboardData?.payments || {};
  const users = dashboardData?.users || {};
  const revenue = dashboardData?.revenue || {};

  const totalInstitutes = getValue(
    institutes,
    ["total", "totalInstitutes", "count"],
    getValue(dashboardData, ["totalInstitutes"], 0),
  );

  const activeInstitutes = getValue(
    institutes,
    ["active", "activeInstitutes"],
    getValue(dashboardData, ["activeInstitutes"], 0),
  );

  const totalSubscriptions = getValue(
    subscriptions,
    ["total", "totalSubscriptions", "count"],
    getValue(dashboardData, ["totalSubscriptions"], 0),
  );

  const activeSubscriptions = getValue(
    subscriptions,
    ["active", "activeSubscriptions"],
    getValue(dashboardData, ["activeSubscriptions"], 0),
  );

  const totalUsers = getValue(
    users,
    ["total", "totalUsers", "count"],
    getValue(dashboardData, ["totalUsers"], 0),
  );

  const totalRevenue = getValue(
    revenue,
    ["total", "totalRevenue", "amount"],
    getValue(dashboardData, ["totalRevenue", "revenue"], 0),
  );

  const successfulPayments = getValue(
    payments,
    ["successful", "success", "successfulPayments"],
    getValue(dashboardData, ["successfulPayments"], 0),
  );

  return (
    <div className="space-y-7">
      {/* PAGE HEADING */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Overview
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor your coaching CRM platform and business performance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchDashboard(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh Dashboard
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertCircle size={17} />
          Some dashboard information could not be refreshed.
        </div>
      )}

      {/* STAT CARDS */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Institutes"
          value={totalInstitutes}
          description={`${activeInstitutes} active institutes`}
          icon={Building2}
          color="indigo"
        />

        <StatCard
          title="Total Subscriptions"
          value={totalSubscriptions}
          description={`${activeSubscriptions} active subscriptions`}
          icon={CreditCard}
          color="blue"
        />

        <StatCard
          title="Platform Revenue"
          value={formatCurrency(totalRevenue)}
          description={`${successfulPayments} successful payments`}
          icon={Wallet}
          color="emerald"
        />

        <StatCard
          title="Institute Users"
          value={totalUsers}
          description="Owners, admins and staff"
          icon={Users}
          color="purple"
        />
      </div>

      {/* REVENUE CHART + QUICK STATS */}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RevenueChart data={monthlyRevenue} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">
            Platform Summary
          </h3>

          <p className="mt-1 text-xs text-slate-500">
            Current platform statistics
          </p>

          <div className="mt-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Active Institutes</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {activeInstitutes}
                </p>
              </div>
              <span className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
                <Building2 size={20} />
              </span>
            </div>

            <div className="h-px bg-slate-100" />

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Active Subscriptions</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {activeSubscriptions}
                </p>
              </div>
              <span className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                <CreditCard size={20} />
              </span>
            </div>

            <div className="h-px bg-slate-100" />

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Total Institute Users</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {totalUsers}
                </p>
              </div>
              <span className="rounded-lg bg-purple-50 p-2.5 text-purple-600">
                <Users size={20} />
              </span>
            </div>

            <div className="h-px bg-slate-100" />

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Successful Payments</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {successfulPayments}
                </p>
              </div>
              <span className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
                <Wallet size={20} />
              </span>
            </div>
          </div>

          <Link
            href="/super-admin/reports"
            className="mt-7 flex items-center justify-center gap-2 rounded-xl bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100"
          >
            View Platform Reports
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>

      {/* RECENT PAYMENTS */}
      <RecentPayments payments={recentPayments} />

      {/* RECENT INSTITUTES + ACTIVITIES */}
      <div className="grid gap-5 xl:grid-cols-2">
        <RecentInstitutes institutes={recentInstitutes} />
        <RecentActivities activities={recentActivities} />
      </div>
    </div>
  );
}
