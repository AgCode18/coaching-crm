"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  BellRing,
  Check,
  CheckCheck,
  Clock,
  CalendarDays,
  AlertTriangle,
  Info,
  XCircle,
  RefreshCw,
  ShieldCheck,
  Building2,
  Eye,
  EyeOff,
} from "lucide-react";

import instituteNotificationService from "@/services/instituteNotificationService";

const unwrap = (response) => response?.data ?? response ?? {};

const getNotification = (response) => {
  const data = unwrap(response);
  return data.notification || data.data?.notification || data;
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getTypeConfig = (type) => {
  switch (String(type || "").toUpperCase()) {
    case "SUCCESS":
      return {
        label: "Success",
        icon: CheckCheck,
        style: "bg-green-100 text-green-700 border-green-200",
      };

    case "WARNING":
      return {
        label: "Warning",
        icon: AlertTriangle,
        style: "bg-amber-100 text-amber-700 border-amber-200",
      };

    case "ERROR":
      return {
        label: "Error",
        icon: XCircle,
        style: "bg-red-100 text-red-700 border-red-200",
      };

    default:
      return {
        label: "Information",
        icon: Info,
        style: "bg-blue-100 text-blue-700 border-blue-200",
      };
  }
};

const getPriorityStyle = (priority) => {
  switch (String(priority || "").toUpperCase()) {
    case "URGENT":
      return "bg-red-100 text-red-700";

    case "HIGH":
      return "bg-orange-100 text-orange-700";

    case "MEDIUM":
      return "bg-amber-100 text-amber-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

export default function InstituteNotificationDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const notificationId = params?.id;

  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchNotification = useCallback(
    async (showRefresh = false) => {
      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const response =
          await instituteNotificationService.getNotificationById(
            notificationId,
          );

        const item = getNotification(response);

        setNotification(item);

        if (item?.id && !item.isRead) {
          await instituteNotificationService.markAsRead(item.id);

          setNotification((previous) =>
            previous
              ? {
                  ...previous,
                  isRead: true,
                  readAt: new Date().toISOString(),
                }
              : previous,
          );
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Notification details load nahi ho sake.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [notificationId],
  );

  useEffect(() => {
    if (notificationId) {
      fetchNotification();
    }
  }, [notificationId, fetchNotification]);

  const handleReadStatus = async () => {
    if (!notification?.id) return;

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      if (notification.isRead) {
        await instituteNotificationService.markAsUnread(notification.id);

        setNotification((previous) => ({
          ...previous,
          isRead: false,
          readAt: null,
        }));

        setSuccess("Notification unread mark kar di gayi hai.");
      } else {
        await instituteNotificationService.markAsRead(notification.id);

        setNotification((previous) => ({
          ...previous,
          isRead: true,
          readAt: new Date().toISOString(),
        }));

        setSuccess("Notification read mark kar di gayi hai.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Notification status update nahi ho saka.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5 p-4 md:p-6">
        <div className="h-8 w-48 animate-pulse rounded bg-gray-200" />
        <div className="h-64 animate-pulse rounded-xl bg-gray-100" />
        <div className="h-40 animate-pulse rounded-xl bg-gray-100" />
      </div>
    );
  }

  if (error && !notification) {
    return (
      <div className="p-4 md:p-6">
        <Link
          href="/institute/notifications"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to Notifications
        </Link>

        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <XCircle className="mx-auto text-red-500" size={32} />

          <h2 className="mt-3 font-semibold text-red-800">
            Unable to load notification
          </h2>

          <p className="mt-2 text-sm text-red-600">{error}</p>

          <button
            onClick={() => fetchNotification()}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!notification) {
    return (
      <div className="p-4 md:p-6">
        <Link
          href="/institute/notifications"
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to Notifications
        </Link>

        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-12 text-center">
          <Bell size={35} className="mx-auto text-gray-400" />

          <h2 className="mt-4 font-semibold text-gray-800">
            Notification not found
          </h2>
        </div>
      </div>
    );
  }

  const typeConfig = getTypeConfig(notification.type);
  const TypeIcon = typeConfig.icon;

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/institute/notifications"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-600"
          >
            <ArrowLeft size={17} />
            Back to Notifications
          </Link>

          <h1 className="text-2xl font-bold text-gray-900">
            Notification Details
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Notification ki complete information.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => fetchNotification(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={handleReadStatus}
            disabled={actionLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {notification.isRead ? <EyeOff size={16} /> : <Check size={16} />}

            {actionLoading
              ? "Please wait..."
              : notification.isRead
                ? "Mark as Unread"
                : "Mark as Read"}
          </button>
        </div>
      </div>

      {/* Feedback */}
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

      {/* Main Notification */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 p-5 md:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${typeConfig.style}`}
            >
              <TypeIcon size={27} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${typeConfig.style}`}
                >
                  {typeConfig.label}
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityStyle(
                    notification.priority,
                  )}`}
                >
                  {notification.priority || "NORMAL"} Priority
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    notification.isRead
                      ? "bg-green-100 text-green-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {notification.isRead ? "Read" : "Unread"}
                </span>
              </div>

              <h2 className="text-xl font-bold leading-snug text-gray-900 md:text-2xl">
                {notification.title || "Untitled Notification"}
              </h2>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500">
                <span className="flex items-center gap-1.5">
                  <CalendarDays size={14} />
                  {formatDate(notification.createdAt)}
                </span>

                {notification.expiresAt && (
                  <span className="flex items-center gap-1.5">
                    <Clock size={14} />
                    Expires: {formatDate(notification.expiresAt)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Message */}
        <div className="p-5 md:p-7">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
            Notification Message
          </h3>

          <div className="whitespace-pre-wrap break-words text-sm leading-8 text-gray-700">
            {notification.message || "No message available."}
          </div>
        </div>
      </div>

      {/* Information Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <InfoCard
          icon={BellRing}
          title="Notification Type"
          value={typeConfig.label}
          description="Category of this notification"
        />

        <InfoCard
          icon={ShieldCheck}
          title="Priority"
          value={notification.priority || "NORMAL"}
          description="Importance level of this notification"
        />

        <InfoCard
          icon={Eye}
          title="Read Status"
          value={notification.isRead ? "Read" : "Unread"}
          description={
            notification.isRead
              ? `Read on ${formatDate(notification.readAt)}`
              : "This notification has not been read yet."
          }
        />

        <InfoCard
          icon={Building2}
          title="Target"
          value={notification.targetType || "Institute"}
          description="Notification audience"
        />
      </div>

      {/* Footer */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-800">Stay updated</p>
          <p className="mt-1 text-xs text-gray-500">
            Institute ke latest updates aur announcements yahan available hain.
          </p>
        </div>

        <Link
          href="/institute/notifications"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <ArrowLeft size={16} />
          All Notifications
        </Link>
      </div>
    </div>
  );
}

function InfoCard({ icon: Icon, title, value, description }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
          <Icon size={19} />
        </div>

        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            {title}
          </p>

          <p className="mt-1 break-words font-semibold text-gray-900">
            {value}
          </p>

          <p className="mt-1 text-xs leading-5 text-gray-500">{description}</p>
        </div>
      </div>
    </div>
  );
}
