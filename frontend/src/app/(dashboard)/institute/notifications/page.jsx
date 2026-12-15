"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Info,
  AlertTriangle,
  XCircle,
  Search,
  RefreshCw,
  Eye,
  EyeOff,
  CalendarDays,
  Inbox,
} from "lucide-react";

import instituteNotificationService from "@/services/instituteNotificationService";

const PAGE_SIZE = 10;

const unwrap = (response) => response?.data ?? response ?? {};

const extractNotifications = (response) => {
  const data = unwrap(response);

  if (Array.isArray(data)) return data;

  return (
    data.notifications ||
    data.records ||
    data.items ||
    data.data?.notifications ||
    []
  );
};

const extractStats = (response) => {
  const data = unwrap(response);

  return data.stats || data.data?.stats || data;
};

const getNotificationIcon = (type) => {
  switch (String(type || "").toUpperCase()) {
    case "SUCCESS":
      return CheckCircleIcon;

    case "WARNING":
      return AlertTriangle;

    case "ERROR":
      return XCircle;

    default:
      return Info;
  }
};

function CheckCircleIcon(props) {
  return <Check {...props} />;
}

const getTypeStyle = (type) => {
  switch (String(type || "").toUpperCase()) {
    case "SUCCESS":
      return "bg-green-100 text-green-700";

    case "WARNING":
      return "bg-amber-100 text-amber-700";

    case "ERROR":
      return "bg-red-100 text-red-700";

    default:
      return "bg-blue-100 text-blue-700";
  }
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getPagination = (response, totalItems, currentPage) => {
  const data = unwrap(response);
  const pagination = data.pagination || data.data?.pagination || {};

  return {
    page: Number(pagination.page || currentPage),
    totalPages: Number(
      pagination.totalPages || Math.ceil(totalItems / PAGE_SIZE) || 1,
    ),
    total: Number(pagination.total || totalItems),
  };
};

export default function InstituteNotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState({});
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });

  const [search, setSearch] = useState("");
  const [readFilter, setReadFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");

  const filters = useMemo(
    () => ({
      page,
      limit: PAGE_SIZE,
      search: search.trim() || undefined,
      isRead: readFilter === "ALL" ? undefined : readFilter === "READ",
      type: typeFilter === "ALL" ? undefined : typeFilter,
      priority: priorityFilter === "ALL" ? undefined : priorityFilter,
    }),
    [page, search, readFilter, typeFilter, priorityFilter],
  );

  const fetchNotifications = useCallback(
    async (showRefresh = false) => {
      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const [notificationResponse, statsResponse] = await Promise.all([
          instituteNotificationService.getNotifications(filters),
          instituteNotificationService.getStats(),
        ]);

        const items = extractNotifications(notificationResponse);
        const statsData = extractStats(statsResponse);

        setNotifications(items);
        setStats(statsData);

        setPagination(getPagination(notificationResponse, items.length, page));
      } catch (err) {
        setError(
          err.response?.data?.message || "Notifications load nahi ho sakin.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filters, page],
  );

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (id) => {
    try {
      setActionLoading(String(id));

      await instituteNotificationService.markAsRead(id);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id
            ? { ...notification, isRead: true, readAt: new Date() }
            : notification,
        ),
      );

      setStats((previous) => ({
        ...previous,
        unread:
          previous.unread != null
            ? Math.max(0, Number(previous.unread) - 1)
            : previous.unread,
        unreadCount:
          previous.unreadCount != null
            ? Math.max(0, Number(previous.unreadCount) - 1)
            : previous.unreadCount,
      }));
    } catch (err) {
      setError(
        err.response?.data?.message || "Notification read mark nahi ho saki.",
      );
    } finally {
      setActionLoading("");
    }
  };

  const handleMarkAsUnread = async (id) => {
    try {
      setActionLoading(String(id));

      await instituteNotificationService.markAsUnread(id);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id
            ? { ...notification, isRead: false, readAt: null }
            : notification,
        ),
      );

      setStats((previous) => ({
        ...previous,
        unread:
          previous.unread != null
            ? Number(previous.unread) + 1
            : previous.unread,
        unreadCount:
          previous.unreadCount != null
            ? Number(previous.unreadCount) + 1
            : previous.unreadCount,
      }));
    } catch (err) {
      setError(
        err.response?.data?.message || "Notification unread mark nahi ho saki.",
      );
    } finally {
      setActionLoading("");
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setActionLoading("all");

      await instituteNotificationService.markAllAsRead();

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
          readAt: notification.readAt || new Date(),
        })),
      );

      setStats((previous) => ({
        ...previous,
        unread: 0,
        unreadCount: 0,
      }));

      await fetchNotifications(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "All notifications read mark nahi ho sakin.",
      );
    } finally {
      setActionLoading("");
    }
  };

  const unreadCount = Number(stats.unreadCount ?? stats.unread ?? 0);

  const totalCount = Number(
    stats.totalCount ?? stats.total ?? pagination.total,
  );

  const successCount = Number(stats.successCount ?? stats.success ?? 0);

  const warningCount = Number(stats.warningCount ?? stats.warning ?? 0);

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
              <BellRing size={23} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Notifications
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Institute ke important updates aur announcements.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => fetchNotifications(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0 || actionLoading === "all"}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck size={16} />
            {actionLoading === "all" ? "Please wait..." : "Mark all as read"}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <XCircle size={18} />
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Notifications"
          value={totalCount}
          icon={Bell}
          color="blue"
        />

        <StatCard
          title="Unread Notifications"
          value={unreadCount}
          icon={BellRing}
          color="amber"
        />

        <StatCard
          title="Success Updates"
          value={successCount}
          icon={Check}
          color="green"
        />

        <StatCard
          title="Warnings"
          value={warningCount}
          icon={AlertTriangle}
          color="red"
        />
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={18} className="text-gray-500" />
          <h2 className="font-semibold text-gray-800">Filter Notifications</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search notifications..."
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={readFilter}
            onChange={(event) => {
              setReadFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All Notifications</option>
            <option value="UNREAD">Unread</option>
            <option value="READ">Read</option>
          </select>

          <select
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All Types</option>
            <option value="INFO">Information</option>
            <option value="SUCCESS">Success</option>
            <option value="WARNING">Warning</option>
            <option value="ERROR">Error</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(event) => {
              setPriorityFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="NORMAL">Normal</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
      </div>

      {/* Notification List */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">All Notifications</h2>
            <p className="mt-1 text-xs text-gray-500">
              {pagination.total} notification(s) found
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            {unreadCount} unread
          </span>
        </div>

        {loading ? (
          <div className="space-y-4 p-6">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="animate-pulse rounded-lg border border-gray-100 p-5"
              >
                <div className="h-4 w-1/3 rounded bg-gray-200" />
                <div className="mt-3 h-3 w-2/3 rounded bg-gray-100" />
                <div className="mt-3 h-3 w-1/4 rounded bg-gray-100" />
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <div className="rounded-full bg-gray-100 p-5 text-gray-400">
              <Inbox size={34} />
            </div>

            <h3 className="mt-4 font-semibold text-gray-800">
              No notifications found
            </h3>

            <p className="mt-1 max-w-sm text-sm text-gray-500">
              Abhi is filter ke according koi notification available nahi hai.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {notifications.map((notification) => {
              const Icon = getNotificationIcon(notification.type);
              const isRead = Boolean(notification.isRead);
              const busy = actionLoading === String(notification.id);

              return (
                <div
                  key={notification.id}
                  className={`flex flex-col gap-4 p-5 transition hover:bg-gray-50 sm:flex-row sm:items-start ${
                    !isRead ? "bg-blue-50/40" : ""
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${getTypeStyle(
                      notification.type,
                    )}`}
                  >
                    <Icon size={21} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm ${
                          !isRead
                            ? "font-bold text-gray-900"
                            : "font-semibold text-gray-700"
                        }`}
                      >
                        {notification.title}
                      </h3>

                      {!isRead && (
                        <span className="h-2 w-2 rounded-full bg-blue-600" />
                      )}

                      {notification.priority && (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-gray-600">
                          {notification.priority}
                        </span>
                      )}

                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${getTypeStyle(
                          notification.type,
                        )}`}
                      >
                        {notification.type || "INFO"}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-gray-600">
                      {notification.message}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <CalendarDays size={13} />
                        {formatDate(notification.createdAt)}
                      </span>

                      {notification.expiresAt && (
                        <span className="flex items-center gap-1">
                          <Clock size={13} />
                          Expires: {formatDate(notification.expiresAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                    <Link
                      href={`/institute/notifications/${notification.id}`}
                      onClick={() => {
                        if (!isRead) {
                          handleMarkAsRead(notification.id);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100"
                    >
                      <Eye size={14} />
                      View
                    </Link>

                    <button
                      onClick={() =>
                        isRead
                          ? handleMarkAsUnread(notification.id)
                          : handleMarkAsRead(notification.id)
                      }
                      disabled={busy}
                      title={isRead ? "Mark as unread" : "Mark as read"}
                      className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-100 hover:text-blue-600 disabled:opacity-50"
                    >
                      {isRead ? <EyeOff size={16} /> : <Check size={16} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!loading && pagination.totalPages > 1 && (
          <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((previous) => Math.max(1, previous - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                onClick={() =>
                  setPage((previous) =>
                    Math.min(pagination.totalPages, previous + 1),
                  )
                }
                disabled={page >= pagination.totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color }) {
  const styles = {
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">
            {Number(value || 0).toLocaleString("en-IN")}
          </h3>
        </div>

        <div className={`rounded-xl p-3 ${styles[color]}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}
