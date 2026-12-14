
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Building2,
  CalendarDays,
  Users,
  RefreshCw,
} from "lucide-react";

import { getNotificationById } from "@/services/superAdminNotificationService";

import {
  NotificationTypeBadge,
  NotificationPriorityBadge,
  NotificationStatusBadge,
} from "@/components/notifications/NotificationBadges";

const getData = (response) => response?.data ?? response ?? {};

const getNotification = (response) => {
  const data = getData(response);
  return data?.notification || data;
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

function InfoItem({ label, value }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-gray-800">
        {value || "—"}
      </p>
    </div>
  );
}

function DetailCard({ title, icon: Icon, children }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
        <Icon size={18} className="text-gray-500" />
        <h2 className="font-semibold text-gray-900">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

export default function NotificationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const notificationId = params?.id;

  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotification = useCallback(async () => {
    if (!notificationId) return;

    setLoading(true);
    setError("");

    try {
      const response = await getNotificationById(notificationId);
      setNotification(getNotification(response));
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to load notification details."
      );
    } finally {
      setLoading(false);
    }
  }, [notificationId]);

  useEffect(() => {
    loadNotification();
  }, [loadNotification]);

  if (loading) {
    return (
      <div className="flex min-h-[350px] items-center justify-center gap-2 text-sm text-gray-500">
        <RefreshCw size={18} className="animate-spin" />
        Loading notification...
      </div>
    );
  }

  if (!notification) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => router.push("/super-admin/notifications")}
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={17} />
          Back to Notifications
        </button>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error || "Notification not found."}
        </div>
      </div>
    );
  }

  const recipients = Array.isArray(notification.recipients)
    ? notification.recipients
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => router.push("/super-admin/notifications")}
          className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900"
        >
          <ArrowLeft size={17} />
          Back to Notifications
        </button>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Notification Details
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              View notification content and its recipients.
            </p>
          </div>

          <button
            onClick={loadNotification}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Notification Content */}
        <div className="space-y-6 xl:col-span-2">
          <DetailCard title="Notification Content" icon={Bell}>
            <div className="flex flex-wrap items-center gap-2">
              <NotificationTypeBadge type={notification.type} />
              <NotificationPriorityBadge
                priority={notification.priority}
              />
              <NotificationStatusBadge
                isActive={notification.isActive}
              />
            </div>

            <h2 className="mt-5 text-xl font-semibold text-gray-900">
              {notification.title}
            </h2>

            <div className="mt-4 whitespace-pre-wrap rounded-lg bg-gray-50 p-5 text-sm leading-7 text-gray-700">
              {notification.message}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 border-t border-gray-100 pt-5 sm:grid-cols-2">
              <InfoItem
                label="Target Type"
                value={notification.targetType}
              />
              <InfoItem
                label="Created At"
                value={formatDate(notification.createdAt)}
              />
              <InfoItem
                label="Expiry Date"
                value={formatDate(notification.expiresAt)}
              />
              <InfoItem
                label="Last Updated"
                value={formatDate(notification.updatedAt)}
              />
            </div>
          </DetailCard>

          <DetailCard title="Recipients" icon={Users}>
            {recipients.length === 0 ? (
              <div className="py-8 text-center">
                <Users
                  size={32}
                  className="mx-auto text-gray-300"
                />
                <p className="mt-2 text-sm text-gray-500">
                  Recipient details are not available.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Institute</th>
                      <th className="px-4 py-3 font-semibold">Read Status</th>
                      <th className="px-4 py-3 font-semibold">Read At</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {recipients.map((recipient) => (
                      <tr key={recipient.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-800">
                            {recipient.institute?.name || "—"}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {recipient.institute?.instituteCode || ""}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              recipient.isRead
                                ? "bg-green-100 text-green-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {recipient.isRead ? "Read" : "Unread"}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-gray-600">
                          {formatDate(recipient.readAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DetailCard>
        </div>

        {/* Summary */}
        <div className="space-y-6">
          <DetailCard title="Delivery Summary" icon={Building2}>
            <div className="space-y-5">
              <InfoItem
                label="Target"
                value={notification.targetType}
              />

              <InfoItem
                label="Total Recipients"
                value={
                  notification._count?.recipients ??
                  recipients.length
                }
              />

              <InfoItem
                label="Read"
                value={
                  notification.readCount ??
                  recipients.filter((item) => item.isRead).length
                }
              />

              <InfoItem
                label="Unread"
                value={
                  notification.unreadCount ??
                  recipients.filter((item) => !item.isRead).length
                }
              />

              <InfoItem
                label="Created At"
                value={formatDate(notification.createdAt)}
              />
            </div>
          </DetailCard>

          <DetailCard title="Notification Timeline" icon={CalendarDays}>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="mt-1 h-2.5 w-2.5 rounded-full bg-blue-500" />
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    Notification Created
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {formatDate(notification.createdAt)}
                  </p>
                </div>
              </div>

              {notification.expiresAt && (
                <div className="flex gap-3">
                  <div className="mt-1 h-2.5 w-2.5 rounded-full bg-amber-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      Expiry Scheduled
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {formatDate(notification.expiresAt)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </DetailCard>
        </div>
      </div>
    </div>
  );
}
