
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  RefreshCw,
  Eye,
  CalendarPlus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  getSubscriptions,
  createSubscription,
  updateSubscriptionStatus,
  extendSubscription,
} from "@/services/superAdminSubscriptionService";

import { getInstitutes } from "@/services/superAdminInstituteService";
import { getPlans } from "@/services/superAdminPlanService";

import SubscriptionFormModal from "@/components/subscriptions/SubscriptionFormModal";
import ExtendSubscriptionModal from "@/components/subscriptions/ExtendSubscriptionModal";
import SubscriptionStatusBadge from "@/components/subscriptions/SubscriptionStatusBadge";

const LIMIT = 10;

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

export default function SuperAdminSubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [institutes, setInstitutes] = useState([]);
  const [plans, setPlans] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState(null);

  const fetchSubscriptions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: LIMIT,
        search: search.trim(),
      };

      if (status !== "ALL") params.status = status;

      const response = await getSubscriptions(params);

      const data = response?.data || response;

      const list = Array.isArray(data)
        ? data
        : data?.subscriptions || data?.data?.subscriptions || [];

      setSubscriptions(list);

      const pagination =
        data?.pagination ||
        data?.data?.pagination ||
        {};

      setTotalPages(Math.max(1, Number(pagination.totalPages || 1)));

      setTotalRecords(
        Number(
          pagination.total ??
          pagination.totalRecords ??
          data?.total ??
          list.length
        )
      );
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to load subscriptions."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  const fetchFormData = useCallback(async () => {
    try {
      const [instituteResponse, planResponse] = await Promise.all([
        getInstitutes({ page: 1, limit: 1000, status: "ACTIVE" }),
        getPlans({ page: 1, limit: 1000 }),
      ]);

      const instituteData = instituteResponse?.data || instituteResponse;
      const planData = planResponse?.data || planResponse;

      setInstitutes(
        Array.isArray(instituteData)
          ? instituteData
          : instituteData?.institutes || []
      );

      setPlans(
        Array.isArray(planData)
          ? planData
          : planData?.plans || []
      );
    } catch {
      setError("Unable to load institutes or plans for subscription creation.");
    }
  }, []);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  useEffect(() => {
    fetchFormData();
  }, [fetchFormData]);

  const handleCreate = async (payload) => {
    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await createSubscription(payload);

      setCreateOpen(false);
      setSuccess("Subscription created successfully.");
      setPage(1);

      await fetchSubscriptions();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to create subscription."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (subscription, newStatus) => {
    const confirmed = window.confirm(
      `Are you sure you want to change this subscription status to ${newStatus}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await updateSubscriptionStatus(subscription.id, newStatus);

      setSuccess(`Subscription status changed to ${newStatus}.`);
      await fetchSubscriptions();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to update subscription status."
      );
    }
  };

  const openExtendModal = (subscription) => {
    setSelectedSubscription(subscription);
    setExtendOpen(true);
  };

  const handleExtend = async (days) => {
    if (!selectedSubscription) return;

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await extendSubscription(selectedSubscription.id, days);

      setExtendOpen(false);
      setSelectedSubscription(null);
      setSuccess(`Subscription extended by ${days} days.`);

      await fetchSubscriptions();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to extend subscription."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Subscription Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage institute subscriptions, renewals and expiry dates.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchSubscriptions}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={18} />
            Assign Subscription
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Subscriptions",
            value: totalRecords,
            color: "text-gray-900",
          },
          {
            label: "Active on Current Page",
            value: subscriptions.filter((item) => item.status === "ACTIVE").length,
            color: "text-green-600",
          },
          {
            label: "Trial on Current Page",
            value: subscriptions.filter((item) => item.status === "TRIAL").length,
            color: "text-blue-600",
          },
          {
            label: "Expired on Current Page",
            value: subscriptions.filter((item) => item.status === "EXPIRED").length,
            color: "text-red-600",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <h3 className={`mt-2 text-2xl font-bold ${item.color}`}>
              {item.value}
            </h3>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search institute or plan..."
            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-indigo-500"
        >
          <option value="ALL">All Statuses</option>
          <option value="TRIAL">Trial</option>
          <option value="ACTIVE">Active</option>
          <option value="EXPIRED">Expired</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">
            All Subscriptions
          </h2>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={30} className="animate-spin text-indigo-600" />
          </div>
        ) : subscriptions.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <AlertCircle size={36} className="mx-auto text-gray-300" />
            <p className="mt-3 font-semibold text-gray-800">
              No subscriptions found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Change your filters or assign a subscription to an institute.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Institute</th>
                  <th className="px-5 py-3 font-semibold">Plan</th>
                  <th className="px-5 py-3 font-semibold">Amount</th>
                  <th className="px-5 py-3 font-semibold">Start Date</th>
                  <th className="px-5 py-3 font-semibold">Expiry Date</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {subscriptions.map((subscription) => (
                  <tr key={subscription.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">
                        {subscription.institute?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {subscription.institute?.instituteCode || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">
                        {subscription.plan?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {subscription.plan?.durationDays
                          ? `${subscription.plan.durationDays} days`
                          : ""}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-900">
                      {formatCurrency(subscription.amount)}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(subscription.startDate)}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(subscription.endDate)}
                    </td>

                    <td className="px-5 py-4">
                      <SubscriptionStatusBadge status={subscription.status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/super-admin/subscriptions/${subscription.id}`}
                          title="View details"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Eye size={16} />
                        </Link>

                        <button
                          onClick={() => openExtendModal(subscription)}
                          title="Extend subscription"
                          className="rounded-lg border border-gray-200 p-2 text-indigo-600 hover:bg-indigo-50"
                        >
                          <CalendarPlus size={16} />
                        </button>

                        <select
                          value={subscription.status}
                          onChange={(event) =>
                            handleStatusChange(subscription, event.target.value)
                          }
                          className="max-w-[135px] rounded-lg border border-gray-200 bg-white px-2 py-2 text-xs font-medium text-gray-700 outline-none focus:border-indigo-500"
                          title="Change subscription status"
                        >
                          <option value={subscription.status}>
                            {subscription.status}
                          </option>
                          {["TRIAL", "ACTIVE", "EXPIRED", "SUSPENDED", "CANCELLED"]
                            .filter((value) => value !== subscription.status)
                            .map((value) => (
                              <option key={value} value={value}>
                                {value}
                              </option>
                            ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex flex-col justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-gray-500">
              Page {page} of {totalPages}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      <SubscriptionFormModal
        open={createOpen}
        onClose={() => {
          if (!submitting) setCreateOpen(false);
        }}
        onSubmit={handleCreate}
        institutes={institutes}
        plans={plans}
        submitting={submitting}
      />

      <ExtendSubscriptionModal
        open={extendOpen}
        onClose={() => {
          if (!submitting) {
            setExtendOpen(false);
            setSelectedSubscription(null);
          }
        }}
        onSubmit={handleExtend}
        subscription={selectedSubscription}
        submitting={submitting}
      />
    </div>
  );
}
