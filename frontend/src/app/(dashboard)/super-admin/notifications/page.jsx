
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Plus,
  Search,
  RefreshCw,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  Users,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import {
  getNotifications,
  getNotificationStats,
  createNotification,
  updateNotificationStatus,
  deleteNotification,
  getActiveInstitutes,
} from "@/services/superAdminNotificationService";

import NotificationFormModal from "@/components/notifications/NotificationFormModal";

import {
  NotificationTypeBadge,
  NotificationPriorityBadge,
  NotificationStatusBadge,
} from "@/components/notifications/NotificationBadges";

const getData = (response) => response?.data ?? response ?? {};

const getRows = (response) => {
  const data = getData(response);

  if (Array.isArray(data)) return data;

  return (
    data?.notifications ||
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
    green: "bg-green-50 text-green-600",
    yellow: "bg-yellow-50 text-yellow-600",
    purple: "bg-purple-50 text-purple-600",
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

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState({});
  const [institutes, setInstitutes] = useState([]);
  const [pagination, setPagination] = useState({});

  const [filters, setFilters] = useState({
    search: "",
    type: "",
    priority: "",
    page: 1,
    limit: 10,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadNotifications = useCallback(async () => {
    const params = {
      page: filters.page,
      limit: filters.limit,
    };

    if (filters.search.trim()) {
      params.search = filters.search.trim();
    }

    if (filters.type) params.type = filters.type;
    if (filters.priority) params.priority = filters.priority;

    const response = await getNotifications(params);

    setNotifications(getRows(response));
    setPagination(getPagination(response));
  }, [filters]);

  const loadStats = useCallback(async () => {
    const response = await getNotificationStats();
    setStats(getData(response));
  }, []);

  const loadInstitutes = useCallback(async () => {
    const response = await getActiveInstitutes();
    const data = getData(response);

    setInstitutes(
      Array.isArray(data)
        ? data
        : data?.institutes || data?.items || data?.records || []
    );
  }, []);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      await Promise.all([
        loadNotifications(),
        loadStats(),
        loadInstitutes(),
      ]);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, [loadNotifications, loadStats, loadInstitutes]);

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

  const handleCreate = async (payload) => {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await createNotification(payload);
      setModalOpen(false);
      setSuccess("Notification created successfully.");

      await Promise.all([loadNotifications(), loadStats()]);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Unable to create notification."
      );
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (notification) => {
    const nextStatus = !notification.isActive;

    setActionId(notification.id);
    setError("");
    setSuccess("");

    try {
      await updateNotificationStatus(notification.id, nextStatus);

      setSuccess(
        `Notification ${nextStatus ? "activated" : "deactivated"
        } successfully.`
      );

      await Promise.all([loadNotifications(), loadStats()]);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Unable to update notification status."
      );
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (notification) => {
    const confirmed = window.confirm(
      `Delete notification "${notification.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setActionId(notification.id);
    setError("");
    setSuccess("");

    try {
      await deleteNotification(notification.id);
      setSuccess("Notification deleted successfully.");

      await Promise.all([loadNotifications(), loadStats()]);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Unable to delete notification."
      );
    } finally {
      setActionId(null);
    }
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
          notifications.length
        ) / filters.limit
      )
    )
  );

  const total = Number(
    pagination?.total ||
    pagination?.totalRecords ||
    notifications.length
  );

  const statCards = [
    {
      title: "Total Notifications",
      value: stats.total ?? stats.totalNotifications ?? 0,
      icon: Bell,
      color: "blue",
    },
    {
      title: "Active Notifications",
      value: stats.active ?? stats.activeNotifications ?? 0,
      icon: CheckCircle2,
      color: "green",
    },
    {
      title: "Inactive Notifications",
      value: stats.inactive ?? stats.inactiveNotifications ?? 0,
      icon: AlertTriangle,
      color: "yellow",
    },
    {
      title: "Total Recipients",
      value: stats.recipients ?? stats.totalRecipients ?? 0,
      icon: Users,
      color: "purple",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Send announcements and important updates to institutes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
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

          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={17} />
            Create Notification
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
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
              placeholder="Search notifications..."
              className={`${inputClass} pl-10`}
            />
          </div>

          {/* Type */}
          <select
            value={filters.type}
            onChange={(e) =>
              updateFilter("type", e.target.value)
            }
            className={inputClass}
          >
            <option value="">All Types</option>
            <option value="INFO">Info</option>
            <option value="SUCCESS">Success</option>
            <option value="WARNING">Warning</option>
            <option value="ERROR">Error</option>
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
            <option value="LOW">Low</option>
            <option value="NORMAL">Normal</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">
              All Notifications
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              {total} notifications found
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-3 font-semibold">
                  Notification
                </th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Priority</th>
                <th className="px-5 py-3 font-semibold">Target</th>
                <th className="px-5 py-3 font-semibold">Recipients</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Created</th>
                <th className="px-5 py-3 text-right font-semibold">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    Loading notifications...
                  </td>
                </tr>
              ) : notifications.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center">
                    <Bell
                      size={34}
                      className="mx-auto text-gray-300"
                    />
                    <p className="mt-3 text-sm text-gray-500">
                      No notifications found.
                    </p>
                  </td>
                </tr>
              ) : (
                notifications.map((notification) => (
                  <tr
                    key={notification.id}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <p className="max-w-[240px] truncate font-semibold text-gray-900">
                        {notification.title}
                      </p>
                      <p className="mt-1 max-w-[240px] truncate text-xs text-gray-500">
                        {notification.message}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <NotificationTypeBadge
                        type={notification.type}
                      />
                    </td>

                    <td className="px-5 py-4">
                      <NotificationPriorityBadge
                        priority={notification.priority}
                      />
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatLabel(notification.targetType)}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {notification._count?.recipients ??
                        notification.recipients?.length ??
                        "—"}
                    </td>

                    <td className="px-5 py-4">
                      <NotificationStatusBadge
                        isActive={notification.isActive}
                      />
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(notification.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/super-admin/notifications/${notification.id}`}
                          title="View details"
                          className="rounded-lg border border-gray-300 p-2 text-gray-600 hover:bg-gray-100"
                        >
                          <Eye size={16} />
                        </Link>

                        <button
                          onClick={() =>
                            handleStatusChange(notification)
                          }
                          disabled={actionId === notification.id}
                          title={
                            notification.isActive
                              ? "Deactivate"
                              : "Activate"
                          }
                          className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                        >
                          {notification.isActive
                            ? "Deactivate"
                            : "Activate"}
                        </button>

                        <button
                          onClick={() => handleDelete(notification)}
                          disabled={actionId === notification.id}
                          title="Delete notification"
                          className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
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

      <NotificationFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
        institutes={institutes}
        saving={saving}
      />
    </div>
  );
}
