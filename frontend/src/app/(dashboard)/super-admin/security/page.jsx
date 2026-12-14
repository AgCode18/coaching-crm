
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  Clock,
  Laptop,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  UserRound,
  XCircle,
} from "lucide-react";

import {
  getSecurityOverview,
  getActiveSessions,
  revokeSession,
  revokeOtherSessions,
  revokeAllSessions,
  getLoginHistory,
} from "@/services/superAdminSecurityService";

const getData = (response) => response?.data ?? response ?? {};

const getRows = (response, keys = []) => {
  const data = getData(response);

  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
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

const getBrowserName = (userAgent = "") => {
  if (/Edg/i.test(userAgent)) return "Microsoft Edge";
  if (/Chrome/i.test(userAgent)) return "Google Chrome";
  if (/Firefox/i.test(userAgent)) return "Mozilla Firefox";
  if (/Safari/i.test(userAgent)) return "Safari";
  return "Unknown Browser";
};

const getDeviceName = (userAgent = "") => {
  if (/Windows/i.test(userAgent)) return "Windows";
  if (/Macintosh|Mac OS/i.test(userAgent)) return "Mac";
  if (/Android/i.test(userAgent)) return "Android";
  if (/iPhone|iPad/i.test(userAgent)) return "iOS";
  if (/Linux/i.test(userAgent)) return "Linux";
  return "Unknown Device";
};

function StatCard({ title, value, icon: Icon, color = "blue" }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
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

function SectionHeader({ title, description, children }) {
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      </div>
      {children}
    </div>
  );
}

export default function SecurityPage() {
  const [activeTab, setActiveTab] = useState("sessions");
  const [overview, setOverview] = useState({});
  const [sessions, setSessions] = useState([]);
  const [loginHistory, setLoginHistory] = useState([]);
  const [sessionPagination, setSessionPagination] = useState({});
  const [historyPagination, setHistoryPagination] = useState({});
  const [sessionPage, setSessionPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadOverview = useCallback(async () => {
    const response = await getSecurityOverview();
    setOverview(getData(response));
  }, []);

  const loadSessions = useCallback(async () => {
    const response = await getActiveSessions({
      page: sessionPage,
      limit: 10,
    });

    setSessions(getRows(response, ["sessions", "items", "records"]));
    setSessionPagination(getPagination(response));
  }, [sessionPage]);

  const loadLoginHistory = useCallback(async () => {
    const response = await getLoginHistory({
      page: historyPage,
      limit: 10,
    });

    setLoginHistory(
      getRows(response, ["loginHistory", "attempts", "items", "records"])
    );
    setHistoryPagination(getPagination(response));
  }, [historyPage]);

  const loadPageData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      await Promise.all([loadOverview(), loadSessions(), loadLoginHistory()]);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to load security information."
      );
    } finally {
      setLoading(false);
    }
  }, [loadOverview, loadSessions, loadLoginHistory]);

  useEffect(() => {
    loadPageData();
  }, [loadPageData]);

  const runAction = async (action, successMessage) => {
    setActionLoading(true);
    setError("");
    setSuccess("");

    try {
      await action();
      setSuccess(successMessage);
      await loadPageData();
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to complete this action."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevokeSession = (sessionId) => {
    if (!window.confirm("Are you sure you want to revoke this session?")) {
      return;
    }

    runAction(
      () => revokeSession(sessionId),
      "Session revoked successfully."
    );
  };

  const handleRevokeOthers = () => {
    if (
      !window.confirm(
        "Are you sure you want to revoke all other active sessions?"
      )
    ) {
      return;
    }

    runAction(
      () => revokeOtherSessions(),
      "Other sessions revoked successfully."
    );
  };

  const handleRevokeAll = () => {
    if (
      !window.confirm(
        "This will revoke every active session, including your current session. Continue?"
      )
    ) {
      return;
    }

    runAction(
      () => revokeAllSessions(),
      "All sessions have been revoked. You may need to log in again."
    );
  };

  const getPageNumber = (pagination, fallback) =>
    Number(pagination?.page || pagination?.currentPage || fallback);

  const getTotalPages = (pagination, rowCount) =>
    Number(
      pagination?.totalPages ||
        pagination?.pages ||
        Math.max(
          1,
          Math.ceil(
            Number(pagination?.total || pagination?.totalRecords || rowCount) /
              10
          )
        )
    );

  const sessionStats = overview?.sessions || {};
  const loginStats = overview?.loginAttempts || overview?.loginHistory || {};

  const stats = [
    {
      title: "Active Sessions",
      value:
        overview?.activeSessions ??
        sessionStats?.active ??
        sessionStats?.total ??
        0,
      icon: Laptop,
      color: "blue",
    },
    {
      title: "Successful Logins",
      value:
        overview?.successfulLogins ??
        loginStats?.successful ??
        loginStats?.successfulAttempts ??
        0,
      icon: ShieldCheck,
      color: "green",
    },
    {
      title: "Failed Login Attempts",
      value:
        overview?.failedLogins ??
        loginStats?.failed ??
        loginStats?.failedAttempts ??
        0,
      icon: ShieldAlert,
      color: "red",
    },
    {
      title: "Total Login Attempts",
      value:
        overview?.totalLoginAttempts ??
        loginStats?.total ??
        loginStats?.totalAttempts ??
        0,
      icon: Activity,
      color: "amber",
    },
  ];

  const sessionCurrentPage = getPageNumber(
    sessionPagination,
    sessionPage
  );
  const sessionTotalPages = getTotalPages(
    sessionPagination,
    sessions.length
  );

  const historyCurrentPage = getPageNumber(
    historyPagination,
    historyPage
  );
  const historyTotalPages = getTotalPages(
    historyPagination,
    loginHistory.length
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Security & Session Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage account sessions and monitor login activity.
          </p>
        </div>

        <button
          onClick={loadPageData}
          disabled={loading || actionLoading}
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
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <span className="flex items-center gap-2">
            <ShieldCheck size={18} />
            {success}
          </span>
          <button onClick={() => setSuccess("")}>
            <XCircle size={17} />
          </button>
        </div>
      )}

      {/* Security Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      {/* Security Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
        <LockKeyhole className="mt-0.5 shrink-0 text-blue-600" size={20} />
        <div>
          <h3 className="text-sm font-semibold text-blue-900">
            Account Security
          </h3>
          <p className="mt-1 text-sm text-blue-800">
            Review active sessions regularly. Revoke sessions you do not
            recognize to protect your Super Admin account.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab("sessions")}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === "sessions"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          Active Sessions
        </button>

        <button
          onClick={() => setActiveTab("history")}
          className={`border-b-2 px-4 py-3 text-sm font-medium ${
            activeTab === "history"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          Login History
        </button>
      </div>

      {/* Active Sessions */}
      {activeTab === "sessions" && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="flex flex-col justify-between gap-4 border-b border-gray-200 p-5 lg:flex-row lg:items-center">
            <SectionHeader
              title="Active Sessions"
              description="Devices and browsers currently signed in to your account."
            />

            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleRevokeOthers}
                disabled={actionLoading || loading}
                className="rounded-lg border border-amber-300 px-3 py-2 text-sm font-medium text-amber-700 hover:bg-amber-50 disabled:opacity-50"
              >
                Revoke Other Sessions
              </button>

              <button
                onClick={handleRevokeAll}
                disabled={actionLoading || loading}
                className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                Revoke All Sessions
              </button>
            </div>
          </div>

          {loading ? (
            <div className="px-5 py-12 text-center text-sm text-gray-500">
              Loading sessions...
            </div>
          ) : sessions.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Laptop className="mx-auto text-gray-300" size={35} />
              <p className="mt-3 text-sm font-medium text-gray-700">
                No active sessions found.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {sessions.map((session) => {
                const userAgent = session.userAgent || "";

                return (
                  <div
                    key={session.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="rounded-xl bg-gray-100 p-3 text-gray-600">
                        <Laptop size={22} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900">
                          {getBrowserName(userAgent)}
                        </h3>

                        <p className="mt-1 text-sm text-gray-600">
                          {getDeviceName(userAgent)}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                          <span>
                            IP: {session.ipAddress || "Unknown"}
                          </span>
                          <span>
                            Last active:{" "}
                            {formatDate(
                              session.lastActiveAt || session.updatedAt
                            )}
                          </span>
                          <span>
                            Expires: {formatDate(session.expiresAt)}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-gray-400">
                          Session ID: {session.id}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleRevokeSession(session.id)}
                      disabled={actionLoading}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                      Revoke Session
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-gray-200 px-5 py-4">
            <p className="text-sm text-gray-500">
              Page {sessionCurrentPage} of {sessionTotalPages}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() =>
                  setSessionPage((page) => Math.max(1, page - 1))
                }
                disabled={loading || sessionCurrentPage <= 1}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                Previous
              </button>

              <button
                onClick={() => setSessionPage((page) => page + 1)}
                disabled={
                  loading || sessionCurrentPage >= sessionTotalPages
                }
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Login History */}
      {activeTab === "history" && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-200 p-5">
            <SectionHeader
              title="Login History"
              description="Review successful and unsuccessful login attempts."
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Email</th>
                  <th className="px-5 py-3 font-semibold">IP Address</th>
                  <th className="px-5 py-3 font-semibold">Device</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Attempted At</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-gray-500"
                    >
                      Loading login history...
                    </td>
                  </tr>
                ) : loginHistory.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-gray-500"
                    >
                      No login history found.
                    </td>
                  </tr>
                ) : (
                  loginHistory.map((attempt) => {
                    const successful =
                      attempt.isSuccessful === true ||
                      attempt.isSuccessful === "true";

                    return (
                      <tr
                        key={attempt.id}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-5 py-4 font-medium text-gray-800">
                          <span className="inline-flex items-center gap-2">
                            <UserRound size={15} className="text-gray-400" />
                            {attempt.email || "—"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {attempt.ipAddress || "—"}
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {getDeviceName(attempt.userAgent || "")}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                              successful
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {successful ? "Successful" : "Failed"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          <span className="inline-flex items-center gap-2">
                            <Clock size={14} className="text-gray-400" />
                            {formatDate(attempt.attemptedAt)}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-gray-200 px-5 py-4">
            <p className="text-sm text-gray-500">
              Page {historyCurrentPage} of {historyTotalPages}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() =>
                  setHistoryPage((page) => Math.max(1, page - 1))
                }
                disabled={loading || historyCurrentPage <= 1}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                Previous
              </button>

              <button
                onClick={() => setHistoryPage((page) => page + 1)}
                disabled={
                  loading || historyCurrentPage >= historyTotalPages
                }
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
