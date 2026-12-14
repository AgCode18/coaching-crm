
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Clock,
  Send,
  UserRound,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  UserCheck,
} from "lucide-react";

import {
  getSupportTicketById,
  updateSupportTicketStatus,
  updateSupportTicketPriority,
  assignSupportTicket,
  replyToSupportTicket,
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

const getData = (response) => response?.data ?? response ?? {};

const getTicket = (response) => {
  const data = getData(response);
  return data?.ticket ?? data?.supportTicket ?? data;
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

export default function SupportTicketDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = params?.id;

  const [ticket, setTicket] = useState(null);
  const [reply, setReply] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [assignedToId, setAssignedToId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadTicket = useCallback(async () => {
    if (!ticketId) return;

    setLoading(true);
    setError("");

    try {
      const response = await getSupportTicketById(ticketId);
      const data = getTicket(response);

      setTicket(data);
      setAssignedToId(data?.assignedToId || "");
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to load support ticket."
      );
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  const performAction = async (action, message) => {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await action();
      setSuccess(message);
      await loadTicket();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to update support ticket."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = (status) => {
    if (status === ticket?.status) return;

    performAction(
      () => updateSupportTicketStatus(ticketId, status),
      "Ticket status updated successfully."
    );
  };

  const handlePriorityChange = (priority) => {
    if (priority === ticket?.priority) return;

    performAction(
      () => updateSupportTicketPriority(ticketId, priority),
      "Ticket priority updated successfully."
    );
  };

  const handleAssignment = (e) => {
    e.preventDefault();

    const value = assignedToId.trim();

    performAction(
      () => assignSupportTicket(ticketId, value || null),
      value
        ? "Ticket assigned successfully."
        : "Ticket assignment removed."
    );
  };

  const handleReply = async (e) => {
    e.preventDefault();

    if (!reply.trim()) {
      setError("Please enter a reply message.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await replyToSupportTicket(ticketId, {
        message: reply.trim(),
        isInternal,
      });

      setReply("");
      setIsInternal(false);
      setSuccess(
        isInternal
          ? "Internal note added successfully."
          : "Reply sent successfully."
      );

      await loadTicket();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to send reply."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading && !ticket) {
    return (
      <div className="flex min-h-[400px] items-center justify-center gap-2 text-sm text-gray-500">
        <RefreshCw size={18} className="animate-spin" />
        Loading ticket details...
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => router.push("/super-admin/support-tickets")}
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={17} />
          Back to Support Tickets
        </button>

        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error || "Support ticket not found."}
        </div>
      </div>
    );
  }

  const replies = Array.isArray(ticket.replies) ? ticket.replies : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <button
            onClick={() => router.push("/super-admin/support-tickets")}
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900"
          >
            <ArrowLeft size={17} />
            Back to Support Tickets
          </button>

          <h1 className="text-2xl font-bold text-gray-900">
            {ticket.ticketNumber || "Support Ticket"}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage ticket details, responses and resolution.
          </p>
        </div>

        <button
          onClick={loadTicket}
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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Main Content */}
        <div className="space-y-6 xl:col-span-2">
          {/* Ticket Details */}
          <DetailCard title="Ticket Information" icon={MessageSquare}>
            <div className="flex flex-wrap items-center gap-2">
              <TicketStatusBadge status={ticket.status} />
              <TicketPriorityBadge priority={ticket.priority} />
              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                {formatLabel(ticket.category)}
              </span>
            </div>

            <h2 className="mt-5 text-lg font-semibold text-gray-900">
              {ticket.subject}
            </h2>

            <div className="mt-4 whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-sm leading-7 text-gray-700">
              {ticket.description}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-gray-100 pt-5 sm:grid-cols-2">
              <InfoItem
                label="Created At"
                value={formatDate(ticket.createdAt)}
              />
              <InfoItem
                label="Last Updated"
                value={formatDate(ticket.updatedAt)}
              />
              <InfoItem
                label="Resolved At"
                value={formatDate(ticket.resolvedAt)}
              />
              <InfoItem
                label="Assigned To ID"
                value={ticket.assignedToId}
              />
            </div>
          </DetailCard>

          {/* Conversation */}
          <DetailCard title="Conversation & Replies" icon={MessageSquare}>
            <div className="space-y-4">
              {replies.length === 0 ? (
                <div className="rounded-lg bg-gray-50 py-10 text-center">
                  <MessageSquare
                    size={30}
                    className="mx-auto text-gray-300"
                  />
                  <p className="mt-2 text-sm text-gray-500">
                    No replies yet.
                  </p>
                </div>
              ) : (
                replies.map((item) => {
                  const internal = item.isInternal === true;

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-4 ${
                        internal
                          ? "border-amber-200 bg-amber-50"
                          : "border-gray-200 bg-white"
                      }`}
                    >
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-2">
                          <div className="rounded-full bg-gray-100 p-2 text-gray-600">
                            <UserRound size={16} />
                          </div>

                          <div>
                            <p className="text-sm font-semibold text-gray-900">
                              {item.senderType === "SUPER_ADMIN"
                                ? "Super Admin"
                                : item.senderType === "INSTITUTE_USER"
                                  ? "Institute User"
                                  : item.senderType || "User"}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatDate(item.createdAt)}
                            </p>
                          </div>
                        </div>

                        {internal && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                            <ShieldCheck size={13} />
                            Internal Note
                          </span>
                        )}
                      </div>

                      <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                        {item.message}
                      </p>
                    </div>
                  );
                })
              )}
            </div>

            {/* Reply Form */}
            <form
              onSubmit={handleReply}
              className="mt-6 border-t border-gray-100 pt-5"
            >
              <label className="mb-2 block text-sm font-semibold text-gray-800">
                Write a Reply
              </label>

              <textarea
                rows={5}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Type your response..."
                className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <label className="mt-3 flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={isInternal}
                  onChange={(e) => setIsInternal(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">
                  Add as internal note
                </span>
              </label>

              <p className="mt-1 pl-6 text-xs text-gray-500">
                Internal notes are intended only for Super Admin staff.
              </p>

              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={saving || !reply.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Send size={16} />
                  {saving
                    ? "Sending..."
                    : isInternal
                      ? "Add Internal Note"
                      : "Send Reply"}
                </button>
              </div>
            </form>
          </DetailCard>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Institute */}
          <DetailCard title="Institute Information" icon={Building2}>
            <div className="space-y-4">
              <InfoItem
                label="Institute Name"
                value={ticket.institute?.name}
              />
              <InfoItem
                label="Institute Code"
                value={ticket.institute?.instituteCode}
              />
              <InfoItem
                label="Email"
                value={ticket.institute?.email}
              />
              <InfoItem
                label="Phone"
                value={ticket.institute?.phone}
              />
              <InfoItem
                label="City"
                value={ticket.institute?.city}
              />
            </div>
          </DetailCard>

          {/* Ticket Controls */}
          <DetailCard title="Ticket Management" icon={UserCheck}>
            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Ticket Status
                </label>

                <select
                  value={ticket.status || "OPEN"}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  disabled={saving}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 disabled:opacity-50"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {formatLabel(status)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Priority
                </label>

                <select
                  value={ticket.priority || "MEDIUM"}
                  onChange={(e) => handlePriorityChange(e.target.value)}
                  disabled={saving}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 disabled:opacity-50"
                >
                  {priorities.map((priority) => (
                    <option key={priority} value={priority}>
                      {formatLabel(priority)}
                    </option>
                  ))}
                </select>
              </div>

              <form onSubmit={handleAssignment} className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Assign to Super Admin ID
                </label>

                <input
                  type="text"
                  value={assignedToId}
                  onChange={(e) => setAssignedToId(e.target.value)}
                  placeholder="Enter Super Admin ID"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Save Assignment
                </button>
              </form>
            </div>
          </DetailCard>

          {/* Timeline */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <CalendarDays size={18} className="text-gray-500" />
              <h2 className="font-semibold text-gray-900">
                Ticket Timeline
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex gap-3">
                <div className="mt-1 h-2.5 w-2.5 rounded-full bg-blue-500" />
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    Ticket Created
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {formatDate(ticket.createdAt)}
                  </p>
                </div>
              </div>

              {ticket.resolvedAt && (
                <div className="flex gap-3">
                  <div className="mt-1 h-2.5 w-2.5 rounded-full bg-green-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      Ticket Resolved
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {formatDate(ticket.resolvedAt)}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <div className="mt-1 h-2.5 w-2.5 rounded-full bg-gray-400" />
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    Last Updated
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {formatDate(ticket.updatedAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-gray-100 pt-4 text-xs text-gray-500">
                <Clock size={14} />
                {replies.length} conversation {replies.length === 1 ? "entry" : "entries"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
