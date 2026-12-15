"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  LifeBuoy,
  Send,
  MessageSquare,
  CalendarDays,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  User,
  Building2,
  Tag,
  Flag,
  Lock,
  Loader2,
  Check,
} from "lucide-react";

import instituteSupportTicketService from "@/services/instituteSupportTicketService";

const unwrap = (response) => response?.data ?? response ?? {};

const extractTicket = (response) => {
  const data = unwrap(response);
  return data.ticket || data.data?.ticket || data;
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusStyles = {
  OPEN: "bg-blue-100 text-blue-700",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  WAITING_FOR_RESPONSE: "bg-purple-100 text-purple-700",
  RESOLVED: "bg-green-100 text-green-700",
  CLOSED: "bg-gray-100 text-gray-600",
};

const priorityStyles = {
  LOW: "bg-gray-100 text-gray-600",
  MEDIUM: "bg-blue-100 text-blue-700",
  HIGH: "bg-orange-100 text-orange-700",
  URGENT: "bg-red-100 text-red-700",
};

export default function InstituteSupportTicketDetailsPage() {
  const params = useParams();
  const ticketId = params?.id;

  const [ticket, setTicket] = useState(null);
  const [replyMessage, setReplyMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [replyLoading, setReplyLoading] = useState(false);
  const [closing, setClosing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchTicket = useCallback(
    async (showRefresh = false) => {
      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const response =
          await instituteSupportTicketService.getTicketById(ticketId);

        setTicket(extractTicket(response));
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Support ticket details load nahi ho sake.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [ticketId],
  );

  useEffect(() => {
    if (ticketId) {
      fetchTicket();
    }
  }, [ticketId, fetchTicket]);

  const handleReply = async (event) => {
    event.preventDefault();

    const message = replyMessage.trim();

    if (!message) {
      setError("Reply message enter karein.");
      return;
    }

    if (ticket?.status === "CLOSED") {
      setError("Closed ticket par reply nahi bhej sakte.");
      return;
    }

    try {
      setReplyLoading(true);
      setError("");
      setSuccess("");

      await instituteSupportTicketService.replyToTicket(ticketId, message);

      setReplyMessage("");
      setSuccess("Reply successfully send ho gaya.");

      await fetchTicket(true);
    } catch (err) {
      setError(err.response?.data?.message || "Reply send nahi ho saka.");
    } finally {
      setReplyLoading(false);
    }
  };

  const handleCloseTicket = async () => {
    const confirmed = window.confirm(
      "Kya aap is support ticket ko close karna chahte hain?",
    );

    if (!confirmed) return;

    try {
      setClosing(true);
      setError("");
      setSuccess("");

      await instituteSupportTicketService.closeTicket(ticketId);

      setSuccess("Support ticket successfully close ho gaya.");

      await fetchTicket(true);
    } catch (err) {
      setError(err.response?.data?.message || "Ticket close nahi ho saka.");
    } finally {
      setClosing(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5 p-4 md:p-6">
        <div className="h-8 w-48 animate-pulse rounded bg-gray-200" />
        <div className="h-48 animate-pulse rounded-xl bg-gray-100" />
        <div className="h-64 animate-pulse rounded-xl bg-gray-100" />
      </div>
    );
  }

  if (error && !ticket) {
    return (
      <div className="p-4 md:p-6">
        <Link
          href="/institute/support-tickets"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to Support Tickets
        </Link>

        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <XCircle size={32} className="mx-auto text-red-500" />

          <h2 className="mt-3 font-semibold text-red-800">
            Unable to load ticket
          </h2>

          <p className="mt-2 text-sm text-red-600">{error}</p>

          <button
            onClick={() => fetchTicket()}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="p-4 md:p-6">
        <Link
          href="/institute/support-tickets"
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to Support Tickets
        </Link>

        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-12 text-center">
          <LifeBuoy size={35} className="mx-auto text-gray-400" />

          <h2 className="mt-4 font-semibold text-gray-800">
            Support ticket not found
          </h2>
        </div>
      </div>
    );
  }

  const replies = Array.isArray(ticket.replies)
    ? ticket.replies
    : Array.isArray(ticket.messages)
      ? ticket.messages
      : [];

  const isClosed = ticket.status === "CLOSED";
  const isResolved = ticket.status === "RESOLVED";

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/institute/support-tickets"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-600"
          >
            <ArrowLeft size={17} />
            Back to Support Tickets
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">Ticket Details</h1>

            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
              #{ticket.ticketNumber || ticket.id}
            </span>
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Support team ke saath conversation aur ticket details.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => fetchTicket(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>

          {!isClosed && !isResolved && (
            <button
              onClick={handleCloseTicket}
              disabled={closing}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {closing ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Lock size={16} />
              )}
              {closing ? "Closing..." : "Close Ticket"}
            </button>
          )}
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

      {/* Ticket Summary */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 p-5 md:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    statusStyles[ticket.status] || statusStyles.OPEN
                  }`}
                >
                  {String(ticket.status || "OPEN").replaceAll("_", " ")}
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    priorityStyles[ticket.priority] || priorityStyles.LOW
                  }`}
                >
                  {ticket.priority || "LOW"} Priority
                </span>

                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                  {String(ticket.category || "OTHER").replaceAll("_", " ")}
                </span>
              </div>

              <h2 className="text-xl font-bold text-gray-900">
                {ticket.subject}
              </h2>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-600">
                {ticket.description}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 bg-gray-50 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryItem
            icon={CalendarDays}
            label="Created On"
            value={formatDate(ticket.createdAt)}
          />

          <SummaryItem
            icon={Clock}
            label="Last Updated"
            value={formatDate(ticket.updatedAt)}
          />

          <SummaryItem
            icon={Flag}
            label="Priority"
            value={ticket.priority || "LOW"}
          />

          <SummaryItem
            icon={CheckCircle2}
            label="Resolved On"
            value={formatDate(ticket.resolvedAt)}
          />
        </div>
      </div>

      {/* Conversation */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <MessageSquare size={19} className="text-blue-600" />
            <h2 className="font-semibold text-gray-900">Ticket Conversation</h2>
          </div>

          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
            {replies.length} message(s)
          </span>
        </div>

        {replies.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <MessageSquare size={32} className="mx-auto text-gray-300" />

            <p className="mt-3 text-sm font-medium text-gray-700">
              No replies yet
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Support team ke saath conversation yahan show hogi.
            </p>
          </div>
        ) : (
          <div className="space-y-5 p-5 md:p-6">
            {replies.map((reply, index) => {
              const isInstituteUser = reply.senderType === "INSTITUTE_USER";

              return (
                <div
                  key={reply.id || index}
                  className={`flex gap-3 ${
                    isInstituteUser ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      isInstituteUser
                        ? "bg-blue-100 text-blue-700"
                        : "bg-purple-100 text-purple-700"
                    }`}
                  >
                    {isInstituteUser ? (
                      <User size={19} />
                    ) : (
                      <LifeBuoy size={19} />
                    )}
                  </div>

                  <div
                    className={`max-w-[85%] min-w-0 ${
                      isInstituteUser ? "text-right" : ""
                    }`}
                  >
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-gray-800">
                        {isInstituteUser ? "Institute" : "Support Team"}
                      </span>

                      <span className="text-xs text-gray-400">
                        {formatDate(reply.createdAt)}
                      </span>
                    </div>

                    <div
                      className={`inline-block rounded-2xl px-4 py-3 text-left ${
                        isInstituteUser
                          ? "rounded-tr-sm bg-blue-600 text-white"
                          : "rounded-tl-sm bg-gray-100 text-gray-700"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-sm leading-7">
                        {reply.message}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reply Form */}
      {isClosed || isResolved ? (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-6 text-center">
          <CheckCircle2 size={30} className="mx-auto text-green-600" />

          <h3 className="mt-3 font-semibold text-gray-800">
            {isClosed ? "Ticket Closed" : "Ticket Resolved"}
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {isClosed
              ? "Is ticket par ab reply nahi bheja ja sakta."
              : "Ye ticket resolved hai. Agar additional help chahiye to naya ticket create karein."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-4">
            <h2 className="font-semibold text-gray-900">Send a Reply</h2>

            <p className="mt-1 text-xs text-gray-500">
              Apna response ya additional information support team ko bhejein.
            </p>
          </div>

          <form onSubmit={handleReply} className="p-5">
            <textarea
              value={replyMessage}
              onChange={(event) => setReplyMessage(event.target.value)}
              rows={4}
              maxLength={5000}
              required
              placeholder="Write your reply here..."
              className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-gray-400">
                {replyMessage.length}/5000 characters
              </p>

              <button
                type="submit"
                disabled={replyLoading || !replyMessage.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {replyLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    Send Reply
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Footer */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
            <LifeBuoy size={20} />
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-800">
              Need more assistance?
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Aap additional issue ke liye naya support ticket create kar sakte
              hain.
            </p>
          </div>
        </div>

        <Link
          href="/institute/support-tickets"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <ArrowLeft size={16} />
          All Tickets
        </Link>
      </div>
    </div>
  );
}

function SummaryItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-white p-2 text-gray-500 shadow-sm">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-gray-800">
          {value}
        </p>
      </div>
    </div>
  );
}
