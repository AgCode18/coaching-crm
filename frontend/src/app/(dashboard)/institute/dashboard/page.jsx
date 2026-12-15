"use client";

import { useEffect, useState } from "react";
import {
  Users,
  GraduationCap,
  UserRound,
  CalendarCheck,
  IndianRupee,
  Wallet,
  TrendingUp,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Activity,
  BookOpen,
  CreditCard,
} from "lucide-react";

import api from "@/lib/api";
import instituteDashboardService from "@/services/instituteDashboardService";



const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function StatCard({ title, value, icon: Icon, color, subtitle }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">{value}</h3>
          {subtitle && <p className="mt-1 text-xs text-gray-500">{subtitle}</p>}
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, subtitle, children, action }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div>
          <h3 className="font-semibold text-gray-900">{title}</h3>
          {subtitle && <p className="mt-1 text-xs text-gray-500">{subtitle}</p>}
        </div>
        {action}
      </div>

      <div className="p-5">{children}</div>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex min-h-32 flex-col items-center justify-center text-center">
      <Activity size={28} className="text-gray-300" />
      <p className="mt-2 text-sm text-gray-500">{message}</p>
    </div>
  );
}

export default function InstituteDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [revenue, setRevenue] = useState([]);
  const [activities, setActivities] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const [overviewRes, revenueRes, activitiesRes] = await Promise.all([
        instituteDashboardService.getOverview(),
        instituteDashboardService.getMonthlyRevenue(),
        instituteDashboardService.getRecentActivities(),
      ]);

      setOverview(overviewRes?.data || overviewRes || {});

      const revenueData = revenueRes?.data?.revenue || revenueRes?.data || [];

      setRevenue(Array.isArray(revenueData) ? revenueData : []);

      const activityData =
        activitiesRes?.data?.activities || activitiesRes?.data || [];

      setActivities(Array.isArray(activityData) ? activityData : []);
    } catch (err) {
      console.error("Institute Dashboard Error:", err);

      setError(err.response?.data?.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-gray-500">
          <RefreshCw size={20} className="animate-spin" />
          <span>Loading dashboard...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="font-medium text-red-700">{error}</p>
        <button
          onClick={fetchDashboard}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  const stats = overview?.stats || overview?.overview || overview || {};

  const institute = overview?.institute || overview?.instituteDetails || {};

  const recentStudents = overview?.recentStudents || [];

  const recentPayments = overview?.recentPayments || [];

  const maxRevenue = Math.max(
    ...revenue.map((item) =>
      Number(item.amount || item.total || item.revenue || 0),
    ),
    1,
  );

  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">
            Welcome to your institute dashboard
          </p>

          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            {institute.name || "Dashboard"}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Here's what's happening at your institute.
          </p>
        </div>

        <button
          onClick={fetchDashboard}
          className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Main Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Students"
          value={stats.totalStudents ?? 0}
          icon={GraduationCap}
          color="bg-blue-50 text-blue-600"
          subtitle={`${stats.activeStudents ?? 0} active students`}
        />

        <StatCard
          title="Total Batches"
          value={stats.totalBatches ?? 0}
          icon={BookOpen}
          color="bg-purple-50 text-purple-600"
          subtitle={`${stats.activeBatches ?? 0} active batches`}
        />

        <StatCard
          title="Total Staff"
          value={stats.totalStaff ?? 0}
          icon={UserRound}
          color="bg-orange-50 text-orange-600"
        />

        <StatCard
          title="Today's Attendance"
          value={stats.todayAttendance ?? 0}
          icon={CalendarCheck}
          color="bg-green-50 text-green-600"
        />
      </div>

      {/* Financial Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Fee Collection"
          value={formatCurrency(stats.totalFeeCollection)}
          icon={IndianRupee}
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="This Month Collection"
          value={formatCurrency(stats.monthlyFeeCollection)}
          icon={TrendingUp}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Today's Collection"
          value={formatCurrency(stats.todayFeeCollection)}
          icon={CreditCard}
          color="bg-violet-50 text-violet-600"
        />

        <StatCard
          title="Pending Fees"
          value={formatCurrency(stats.pendingFees)}
          icon={Wallet}
          color="bg-red-50 text-red-600"
        />
      </div>

      {/* Revenue and Activities */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionCard
            title="Monthly Fee Collection"
            subtitle="Month-wise collection overview"
          >
            {revenue.length === 0 ? (
              <EmptyState message="No revenue data available." />
            ) : (
              <div className="space-y-4">
                <div className="flex h-56 items-end gap-2 overflow-x-auto border-b border-gray-100 pb-2">
                  {revenue.map((item, index) => {
                    const amount = Number(
                      item.amount || item.total || item.revenue || 0,
                    );

                    const height = Math.max(
                      (amount / maxRevenue) * 100,
                      amount > 0 ? 5 : 0,
                    );

                    const month =
                      item.monthName ||
                      monthNames[
                        Number(item.month) > 0 ? Number(item.month) - 1 : index
                      ];

                    return (
                      <div
                        key={item.month || index}
                        className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2"
                      >
                        <span className="text-[10px] font-medium text-gray-500">
                          {amount > 0 ? formatCurrency(amount) : ""}
                        </span>

                        <div
                          className="w-full max-w-12 rounded-t-md bg-blue-500 transition-all hover:bg-blue-600"
                          style={{
                            height: `${height}%`,
                            minHeight: amount > 0 ? "5px" : "0",
                          }}
                          title={formatCurrency(amount)}
                        />

                        <span className="text-xs text-gray-500">{month}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
                  Fee collection
                </div>
              </div>
            )}
          </SectionCard>
        </div>

        <SectionCard
          title="Recent Activities"
          subtitle="Latest institute activities"
        >
          {activities.length === 0 ? (
            <EmptyState message="No recent activities." />
          ) : (
            <div className="space-y-5">
              {activities.slice(0, 6).map((activity, index) => (
                <div key={activity.id || index} className="flex gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                    <Activity size={17} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-800">
                      {activity.description ||
                        activity.action ||
                        "Institute activity"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {formatDate(activity.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* Recent Students */}
      <SectionCard
        title="Recent Students"
        subtitle="Recently admitted students"
      >
        {recentStudents.length === 0 ? (
          <EmptyState message="No students found." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs uppercase text-gray-500">
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Admission No.</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Admission Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>

              <tbody>
                {recentStudents.map((student) => (
                  <tr
                    key={student.id}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {student.name}
                    </td>

                    <td className="px-4 py-3 text-gray-600">
                      {student.admissionNumber || "—"}
                    </td>

                    <td className="px-4 py-3 text-gray-600">
                      {student.phone || "—"}
                    </td>

                    <td className="px-4 py-3 text-gray-600">
                      {formatDate(student.createdAt)}
                    </td>

                    <td className="px-4 py-3">
                      <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                        {student.status || "ACTIVE"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Recent Payments */}
      <SectionCard
        title="Recent Fee Payments"
        subtitle="Latest fee transactions"
      >
        {recentPayments.length === 0 ? (
          <EmptyState message="No recent payments found." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs uppercase text-gray-500">
                  <th className="px-4 py-3 font-medium">Receipt No.</th>
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Payment Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>

              <tbody>
                {recentPayments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {payment.receiptNumber || "—"}
                    </td>

                    <td className="px-4 py-3 text-gray-600">
                      {payment.student?.name || payment.studentName || "—"}
                    </td>

                    <td className="px-4 py-3 font-semibold text-gray-800">
                      {formatCurrency(payment.amount)}
                    </td>

                    <td className="px-4 py-3 text-gray-600">
                      {formatDate(payment.paidAt)}
                    </td>

                    <td className="px-4 py-3">
                      <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                        {payment.status || "SUCCESS"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
