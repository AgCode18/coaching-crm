
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  RefreshCw,
  MessageSquare,
  Ticket,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react";

import {
  getSupportTickets,
  getSupportTicketStats,
} from "@/services/superAdminSupportTicketService";

import {
  TicketStatusBadge,
  TicketPriorityBadge,
} from "@/components/support-tickets/TicketBadges";

const statuses = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_FOR_RESPONSE",
  "RESOLVED",
  "CLOSED",
];

const priorities = ["LOW", "MEDIUM", "HIGH", "URGENT"];

const categories = [
  "TECHNICAL",
  "BILLING",
  "SUBSCRIPTION",
  "ACCOUNT",
  "OTHER",
];

const getData = (response) => response?.data ?? response ?? {};

const getRows = (response) => {
  const data = getData(response);

  if (Array.isArray(data)) return data;

  return (
    data?.tickets ||
    data?.items ||
    data?.records ||
    data?.results ||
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

const formatLabel = (value = "") =>
  String(value)
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

// Common input and select styling
const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-900 caret-blue-600 outline-none placeholder:font-normal placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition [color-scheme:light] [&:-webkit-autofill]:[-webkit-text-fill-color:#111827]";

function StatCard({ title, value, icon: Icon, color }) {
  const styles = {
    blue: "bg-blue-50 text-blue-600",
    yellow: "bg-yellow-50 text-yellow-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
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

        <div className={`rounded-xl p-3 ${styles[color]}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

export default function SupportTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState({});
  const [pagination, setPagination] = useState({});

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    priority: "",
    category: "",
    page: 1,
    limit: 10,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = useCallback(async () => {
    const response = await getSupportTicketStats();
    setStats(getData(response));
  }, []);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = {
        page: filters.page,
        limit: filters.limit,
      };

      if (filters.search.trim()) {
        params.search = filters.search.trim();
      }

      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.category) params.category = filters.category;

      const response = await getSupportTickets(params);

      setTickets(getRows(response));
      setPagination(getPagination(response));
    } catch (err) {
      setTickets([]);
      setError(
        err?.response?.data?.message ||
        "Unable to load support tickets."
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const loadPage = useCallback(async () => {
    try {
      await Promise.all([loadStats(), loadTickets()]);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Unable to load support ticket information."
      );
    }
  }, [loadStats, loadTickets]);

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
          tickets.length
        ) / filters.limit
      )
    )
  );

  const total = Number(
    pagination?.total ||
    pagination?.totalRecords ||
    pagination?.count ||
    tickets.length
  );

  const statCards = [
    {
      title: "Total Tickets",
      value: stats.total ?? stats.totalTickets ?? 0,
      icon: Ticket,
      color: "blue",
    },
    {
      title: "Open Tickets",
      value: stats.open ?? stats.openTickets ?? 0,
      icon: AlertCircle,
      color: "yellow",
    },
    {
      title: "In Progress",
      value: stats.inProgress ?? stats.inProgressTickets ?? 0,
      icon: Clock,
      color: "red",
    },
    {
      title: "Resolved",
      value: stats.resolved ?? stats.resolvedTickets ?? 0,
      icon: CheckCircle2,
      color: "green",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Support Tickets
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage institute support requests and resolve issues.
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

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {/* Search */}
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={filters.search}
              onChange={(e) =>
                updateFilter("search", e.target.value)
              }
              placeholder="Search ticket..."
              className={`${inputClass} pl-10`}
            />
          </div>

          {/* Status */}
          <select
            value={filters.status}
            onChange={(e) =>
              updateFilter("status", e.target.value)
            }
            className={inputClass}
          >
            <option value="">All Statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {formatLabel(status)}
              </option>
            ))}
          </select>

          {/* Priority */}
          <select
            value={filters.priority}
            onChange={(e) =>
              updateFilter("priority", e.target.value)
            }
            className={inputClass}
          >
            <option value="">All Priorities</option>
            {priorities.map((priority) => (
              <option key={priority} value={priority}>
                {formatLabel(priority)}
              </option>
            ))}
          </select>

          {/* Category */}
          <select
            value={filters.category}
            onChange={(e) =>
              updateFilter("category", e.target.value)
            }
            className={inputClass}
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {formatLabel(category)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tickets Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">
              All Support Tickets
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              {total} tickets found
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Ticket</th>
                <th className="px-5 py-3 font-semibold">Institute</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 font-semibold">Priority</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Created</th>
                <th className="px-5 py-3 text-right font-semibold">
                  Action
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    Loading support tickets...
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center"
                  >
                    <MessageSquare
                      size={34}
                      className="mx-auto text-gray-300"
                    />
                    <p className="mt-3 text-sm text-gray-500">
                      No support tickets found.
                    </p>
                  </td>
                </tr>
              ) : (
                tickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">
                        {ticket.ticketNumber || "—"}
                      </p>
                      <p className="mt-1 max-w-[220px] truncate text-xs text-gray-500">
                        {ticket.subject}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">
                        {ticket.institute?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {ticket.institute?.email || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatLabel(ticket.category)}
                    </td>

                    <td className="px-5 py-4">
                      <TicketPriorityBadge
                        priority={ticket.priority}
                      />
                    </td>

                    <td className="px-5 py-4">
                      <TicketStatusBadge status={ticket.status} />
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(ticket.createdAt)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/super-admin/support-tickets/${ticket.id}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100"
                      >
                        <Eye size={15} />
                        View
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
