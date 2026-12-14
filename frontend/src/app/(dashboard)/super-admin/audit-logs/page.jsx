
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Search,
  RefreshCw,
  Eye,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Users,
  Building2,
  CalendarDays,
  Filter,
} from "lucide-react";

import {
  getAuditLogs,
  getAuditLogStats,
} from "@/services/superAdminAuditLogService";

import {
  ActorTypeBadge,
  ActionBadge,
  formatAuditLabel,
} from "@/components/audit-logs/AuditLogBadges";

const getData = (response) => response?.data ?? response ?? {};

const getRows = (response) => {
  const data = getData(response);

  if (Array.isArray(data)) return data;

  return (
    data?.logs ||
    data?.auditLogs ||
    data?.items ||
    data?.records ||
    []
  );
};

const getPagination = (response) => {
  const data = getData(response);
  return data?.pagination || data?.meta || {};
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function StatCard({ title, value, icon: Icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
    green: "bg-green-50 text-green-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">
            {value ?? 0}
          </h3>
        </div>

        <div className={`rounded-xl p-3 ${colors[color]}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

const initialFilters = {
  search: "",
  actorType: "",
  action: "",
  entityType: "",
  instituteId: "",
  dateFrom: "",
  dateTo: "",
  page: 1,
  limit: 10,
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({});
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState(initialFilters);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLogs = useCallback(async () => {
    const params = {
      page: filters.page,
      limit: filters.limit,
    };

    [
      "search",
      "actorType",
      "action",
      "entityType",
      "instituteId",
      "dateFrom",
      "dateTo",
    ].forEach((key) => {
      if (filters[key]) params[key] = filters[key];
    });

    const response = await getAuditLogs(params);

    setLogs(getRows(response));
    setPagination(getPagination(response));
  }, [filters]);

  const loadStats = useCallback(async () => {
    const response = await getAuditLogStats();
    setStats(getData(response));
  }, []);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      await Promise.all([loadLogs(), loadStats()]);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to load audit logs."
      );
    } finally {
      setLoading(false);
    }
  }, [loadLogs, loadStats]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1,
    }));
  };

  const clearFilters = () => {
    setFilters(initialFilters);
  };

  const currentPage = Number(
    pagination?.page || pagination?.currentPage || filters.page
  );

  const totalPages = Number(
    pagination?.totalPages ||
      pagination?.pages ||
      Math.max(
        1,
        Math.ceil(
          Number(
            pagination?.total ||
              pagination?.totalRecords ||
              logs.length
          ) / filters.limit
        )
      )
  );

  const total = Number(
    pagination?.total ||
      pagination?.totalRecords ||
      logs.length
  );

  const statCards = [
    {
      title: "Total Activities",
      value: stats.total ?? stats.totalLogs ?? stats.totalActivities ?? 0,
      icon: Activity,
      color: "blue",
    },
    {
      title: "Super Admin Actions",
      value: stats.superAdmin ?? stats.superAdminActions ?? 0,
      icon: ShieldCheck,
      color: "purple",
    },
    {
      title: "Institute User Actions",
      value: stats.instituteUsers ?? stats.instituteUserActions ?? 0,
      icon: Users,
      color: "green",
    },
    {
      title: "System Activities",
      value: stats.system ?? stats.systemActivities ?? 0,
      icon: Building2,
      color: "orange",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Audit Logs
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Track platform activities and monitor administrative actions.
          </p>
        </div>

        <button
          onClick={loadPage}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-gray-500" />
            <h2 className="font-semibold text-gray-900">
              Filter Activities
            </h2>
          </div>

          <button
            onClick={clearFilters}
            className="text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            Clear Filters
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Search */}
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
              placeholder="Search activities..."
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          {/* Actor */}
          <select
            value={filters.actorType}
            onChange={(e) => updateFilter("actorType", e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All Actors</option>
            <option value="SUPER_ADMIN">Super Admin</option>
            <option value="INSTITUTE_USER">Institute User</option>
            <option value="SYSTEM">System</option>
          </select>

          {/* Action */}
          <input
            value={filters.action}
            onChange={(e) => updateFilter("action", e.target.value)}
            placeholder="Action (e.g. CREATE)"
            className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          />

          {/* Entity */}
          <input
            value={filters.entityType}
            onChange={(e) => updateFilter("entityType", e.target.value)}
            placeholder="Entity type"
            className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          />

          {/* Institute ID */}
          <input
            value={filters.instituteId}
            onChange={(e) => updateFilter("instituteId", e.target.value)}
            placeholder="Institute ID"
            className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          />

          {/* Date From */}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">
              From Date
            </label>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => updateFilter("dateFrom", e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">
              To Date
            </label>
            <input
              type="date"
              value={filters.dateTo}
              min={filters.dateFrom || undefined}
              onChange={(e) => updateFilter("dateTo", e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          {/* Limit */}
          <select
            value={filters.limit}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                limit: Number(e.target.value),
                page: 1,
              }))
            }
            className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value={10}>10 per page</option>
            <option value={20}>20 per page</option>
            <option value={50}>50 per page</option>
            <option value={100}>100 per page</option>
          </select>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-gray-900">
              Activity History
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              {total} activity records found
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-500">
            <CalendarDays size={15} />
            Newest activities first
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Activity</th>
                <th className="px-5 py-3 font-semibold">Actor</th>
                <th className="px-5 py-3 font-semibold">Action</th>
                <th className="px-5 py-3 font-semibold">Entity</th>
                <th className="px-5 py-3 font-semibold">Institute</th>
                <th className="px-5 py-3 font-semibold">IP Address</th>
                <th className="px-5 py-3 font-semibold">Date & Time</th>
                <th className="px-5 py-3 text-right font-semibold">Details</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    Loading audit logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-14 text-center">
                    <Activity
                      size={34}
                      className="mx-auto text-gray-300"
                    />
                    <p className="mt-3 text-sm text-gray-500">
                      No activity records found.
                    </p>
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="max-w-[230px] font-medium text-gray-900">
                        {log.description || formatAuditLabel(log.action)}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        ID: {log.id}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <ActorTypeBadge type={log.actorType} />
                    </td>

                    <td className="px-5 py-4">
                      <ActionBadge action={log.action} />
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-700">
                        {log.entityType || "—"}
                      </p>
                      {log.entityId && (
                        <p className="mt-1 text-xs text-gray-400">
                          ID: {log.entityId}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {log.institute?.name ||
                        log.instituteName ||
                        (log.instituteId
                          ? `ID: ${log.instituteId}`
                          : "Platform")}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {log.ipAddress || "—"}
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap text-gray-600">
                      {formatDate(log.createdAt)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/super-admin/audit-logs/${log.id}`}
                        title="View details"
                        className="inline-flex rounded-lg border border-gray-300 p-2 text-gray-600 hover:bg-gray-100"
                      >
                        <Eye size={16} />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row">
          <p className="text-sm text-gray-500">
            Page {currentPage} of {totalPages}
          </p>

          <div className="flex gap-2">
            <button
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  page: Math.max(1, prev.page - 1),
                }))
              }
              disabled={loading || currentPage <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  page: prev.page + 1,
                }))
              }
              disabled={loading || currentPage >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
