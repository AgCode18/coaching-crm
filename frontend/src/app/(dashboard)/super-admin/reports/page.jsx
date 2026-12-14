"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Building2,
  CreditCard,
  Download,
  FileBarChart,
  RefreshCw,
  Search,
  Users,
  Wallet,
} from "lucide-react";

import {
  getReportOverview,
  getInstituteReport,
  getSubscriptionReport,
  getPaymentReport,
  getUserReport,
  getAuditLogReport,
  exportReport,
} from "@/services/superAdminReportService";

const reportTabs = [
  { id: "overview", label: "Overview", icon: FileBarChart },
  { id: "institutes", label: "Institutes", icon: Building2 },
  { id: "subscriptions", label: "Subscriptions", icon: CreditCard },
  { id: "payments", label: "Payments", icon: Wallet },
  { id: "users", label: "Users", icon: Users },
  { id: "audit-logs", label: "Audit Logs", icon: Activity },
];

const reportConfig = {
  institutes: {
    title: "Institute Reports",
    exportType: "institutes",
    columns: [
      ["name", "Institute"],
      ["instituteCode", "Code"],
      ["email", "Email"],
      ["city", "City"],
      ["status", "Status"],
      ["createdAt", "Created At"],
    ],
  },
  subscriptions: {
    title: "Subscription Reports",
    exportType: "subscriptions",
    columns: [
      ["institute.name", "Institute"],
      ["plan.name", "Plan"],
      ["status", "Status"],
      ["amount", "Amount"],
      ["startDate", "Start Date"],
      ["endDate", "End Date"],
    ],
  },
  payments: {
    title: "Payment Reports",
    exportType: "payments",
    columns: [
      ["institute.name", "Institute"],
      ["amount", "Amount"],
      ["currency", "Currency"],
      ["status", "Status"],
      ["provider", "Provider"],
      ["paidAt", "Paid At"],
    ],
  },
  users: {
    title: "User Reports",
    exportType: "users",
    columns: [
      ["institute.name", "Institute"],
      ["role", "Role"],
      ["_count", "User Count"],
    ],
  },
  "audit-logs": {
    title: "Audit Log Reports",
    exportType: "audit-logs",
    columns: [
      ["actorType", "Actor"],
      ["action", "Action"],
      ["entityType", "Entity"],
      ["description", "Description"],
      ["createdAt", "Date"],
    ],
  },
};

const getValue = (object, path) => {
  if (!object || !path) return "-";

  const value = path
    .split(".")
    .reduce((current, key) => current?.[key], object);

  if (value === null || value === undefined || value === "") return "-";

  if (path === "_count") {
    if (typeof value === "object") {
      return Object.values(value).join(" / ");
    }
  }

  return value;
};

const formatDate = (value) => {
  if (!value || value === "-") return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatAmount = (value) => {
  if (value === null || value === undefined) return "-";

  return `₹${Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
};

const getStatusStyle = (status) => {
  const value = String(status || "").toUpperCase();

  if (["ACTIVE", "SUCCESS", "PAID", "RESOLVED"].includes(value)) {
    return "bg-green-100 text-green-700";
  }

  if (["EXPIRED", "FAILED", "SUSPENDED", "CANCELLED"].includes(value)) {
    return "bg-red-100 text-red-700";
  }

  if (
    ["PENDING", "TRIAL", "IN_PROGRESS", "WAITING_FOR_RESPONSE"].includes(value)
  ) {
    return "bg-yellow-100 text-yellow-700";
  }

  return "bg-gray-100 text-gray-700";
};

const extractRows = (response) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;

  return (
    data?.items ||
    data?.records ||
    data?.results ||
    data?.rows ||
    data?.payments ||
    data?.institutes ||
    data?.subscriptions ||
    data?.users ||
    data?.auditLogs ||
    []
  );
};

const extractPagination = (response) => {
  const data = response?.data ?? response;

  return data?.pagination || data?.meta || data?.paginationData || {};
};

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">
            {value ?? 0}
          </h3>
          {description && (
            <p className="mt-1 text-xs text-gray-500">{description}</p>
          )}
        </div>

        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    search: "",
    dateFrom: "",
    dateTo: "",
    page: 1,
    limit: 10,
  });

  const requestParams = useMemo(() => {
    const params = {
      page: filters.page,
      limit: filters.limit,
    };

    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.dateFrom) params.dateFrom = filters.dateFrom;
    if (filters.dateTo) params.dateTo = filters.dateTo;

    return params;
  }, [filters]);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getReportOverview();
      setOverview(response?.data ?? response);
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to load report overview.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchReport = useCallback(async () => {
    if (activeTab === "overview") {
      await fetchOverview();
      return;
    }

    setLoading(true);
    setError("");

    try {
      const fetchers = {
        institutes: getInstituteReport,
        subscriptions: getSubscriptionReport,
        payments: getPaymentReport,
        users: getUserReport,
        "audit-logs": getAuditLogReport,
      };

      const response = await fetchers[activeTab](requestParams);

      setRows(extractRows(response));
      setPagination(extractPagination(response));
    } catch (err) {
      setRows([]);
      setError(err?.response?.data?.message || "Unable to load report data.");
    } finally {
      setLoading(false);
    }
  }, [activeTab, requestParams, fetchOverview]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const changeTab = (tab) => {
    setActiveTab(tab);
    setFilters((prev) => ({
      ...prev,
      page: 1,
      search: "",
      dateFrom: "",
      dateTo: "",
    }));
    setRows([]);
    setError("");
  };

  const updateFilter = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1,
    }));
  };

  const handleExport = async () => {
    const config = reportConfig[activeTab];
    if (!config) return;

    setExporting(true);
    setError("");

    try {
      const blob = await exportReport(config.exportType, {
        search: filters.search || undefined,
        dateFrom: filters.dateFrom || undefined,
        dateTo: filters.dateTo || undefined,
      });

      const fileUrl = window.URL.createObjectURL(
        new Blob([blob], { type: "text/csv;charset=utf-8;" }),
      );

      const link = document.createElement("a");
      link.href = fileUrl;
      link.download = `${activeTab}-report-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(fileUrl);
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to export report.");
    } finally {
      setExporting(false);
    }
  };

  const getPage = () =>
    Number(pagination?.page || pagination?.currentPage || filters.page);

  const getTotalPages = () =>
    Number(
      pagination?.totalPages ||
        pagination?.pages ||
        Math.ceil(
          Number(pagination?.total || pagination?.totalRecords || rows.length) /
            filters.limit,
        ) ||
        1,
    );

  const getTotalRecords = () =>
    Number(
      pagination?.total ||
        pagination?.totalRecords ||
        pagination?.count ||
        rows.length,
    );

  const overviewData = overview || {};

  const stats = [
    {
      title: "Total Institutes",
      value:
        overviewData.totalInstitutes ?? overviewData.institutes?.total ?? 0,
      icon: Building2,
    },
    {
      title: "Total Users",
      value: overviewData.totalUsers ?? overviewData.users?.total ?? 0,
      icon: Users,
    },
    {
      title: "Active Subscriptions",
      value:
        overviewData.activeSubscriptions ??
        overviewData.subscriptions?.active ??
        0,
      icon: CreditCard,
    },
    {
      title: "Total Revenue",
      value: formatAmount(
        overviewData.totalRevenue ?? overviewData.revenue?.total ?? 0,
      ),
      icon: Wallet,
    },
  ];

  const config = reportConfig[activeTab];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Reports & Analytics
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor platform performance and download detailed reports.
          </p>
        </div>

        <button
          onClick={fetchReport}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <div className="flex min-w-max gap-1 p-2">
          {reportTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => changeTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Overview */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <StatCard key={stat.title} {...stat} />
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <h2 className="font-semibold text-gray-900">
                Subscription Summary
              </h2>

              <div className="mt-5 space-y-4">
                {[
                  [
                    "Active",
                    overviewData.activeSubscriptions ??
                      overviewData.subscriptions?.active,
                  ],
                  [
                    "Trial",
                    overviewData.trialSubscriptions ??
                      overviewData.subscriptions?.trial,
                  ],
                  [
                    "Expired",
                    overviewData.expiredSubscriptions ??
                      overviewData.subscriptions?.expired,
                  ],
                  [
                    "Suspended",
                    overviewData.suspendedSubscriptions ??
                      overviewData.subscriptions?.suspended,
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0"
                  >
                    <span className="text-sm text-gray-600">{label}</span>
                    <span className="font-semibold text-gray-900">
                      {value ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <h2 className="font-semibold text-gray-900">Payment Summary</h2>

              <div className="mt-5 space-y-4">
                {[
                  [
                    "Successful Payments",
                    overviewData.successfulPayments ??
                      overviewData.payments?.successful,
                  ],
                  [
                    "Pending Payments",
                    overviewData.pendingPayments ??
                      overviewData.payments?.pending,
                  ],
                  [
                    "Failed Payments",
                    overviewData.failedPayments ??
                      overviewData.payments?.failed,
                  ],
                  [
                    "Total Revenue",
                    formatAmount(
                      overviewData.totalRevenue ??
                        overviewData.revenue?.total ??
                        0,
                    ),
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0"
                  >
                    <span className="text-sm text-gray-600">{label}</span>
                    <span className="font-semibold text-gray-900">
                      {value ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report Filters */}
      {config && (
        <>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-end">
              <div className="flex-1">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Search
                </label>
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    value={filters.search}
                    onChange={(e) => updateFilter("search", e.target.value)}
                    placeholder="Search report..."
                    className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  From Date
                </label>
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => updateFilter("dateFrom", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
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

              <button
                onClick={handleExport}
                disabled={exporting || loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                <Download size={16} />
                {exporting ? "Exporting..." : "Export CSV"}
              </button>
            </div>
          </div>

          {/* Report Table */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="flex flex-col justify-between gap-2 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-semibold text-gray-900">{config.title}</h2>
                <p className="mt-1 text-xs text-gray-500">
                  {getTotalRecords()} records found
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    {config.columns.map(([, label]) => (
                      <th key={label} className="px-5 py-3 font-semibold">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={config.columns.length}
                        className="px-5 py-12 text-center text-gray-500"
                      >
                        Loading report...
                      </td>
                    </tr>
                  ) : rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={config.columns.length}
                        className="px-5 py-12 text-center text-gray-500"
                      >
                        No records found.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, index) => (
                      <tr
                        key={row.id || `${activeTab}-${index}`}
                        className="hover:bg-gray-50"
                      >
                        {config.columns.map(([field, label]) => {
                          let value = getValue(row, field);

                          if (
                            [
                              "createdAt",
                              "startDate",
                              "endDate",
                              "paidAt",
                            ].includes(field)
                          ) {
                            value = formatDate(value);
                          }

                          if (field === "amount") {
                            value = formatAmount(value);
                          }

                          if (field === "status") {
                            return (
                              <td key={label} className="px-5 py-4">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusStyle(value)}`}
                                >
                                  {value}
                                </span>
                              </td>
                            );
                          }

                          if (field === "description") {
                            value = String(value).slice(0, 70);
                          }

                          return (
                            <td
                              key={label}
                              className="max-w-[250px] truncate px-5 py-4 text-gray-700"
                            >
                              {value}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row">
              <p className="text-sm text-gray-500">
                Page {getPage()} of {Math.max(getTotalPages(), 1)}
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      page: Math.max(1, prev.page - 1),
                    }))
                  }
                  disabled={loading || getPage() <= 1}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      page: prev.page + 1,
                    }))
                  }
                  disabled={loading || getPage() >= getTotalPages()}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
