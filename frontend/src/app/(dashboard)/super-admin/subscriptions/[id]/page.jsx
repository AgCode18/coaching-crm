
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  RefreshCw,
  Building2,
  CreditCard,
  CalendarDays,
  Users,
  IndianRupee,
  Clock,
  AlertCircle,
  Loader2,
  CalendarPlus,
} from "lucide-react";

import {
  getSubscriptionById,
  extendSubscription,
} from "@/services/superAdminSubscriptionService";

import SubscriptionStatusBadge from "@/components/subscriptions/SubscriptionStatusBadge";
import ExtendSubscriptionModal from "@/components/subscriptions/ExtendSubscriptionModal";

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-gray-100 p-2 text-gray-600">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-gray-900">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

export default function SubscriptionDetailsPage() {
  const params = useParams();
  const subscriptionId = params?.id;

  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [extendOpen, setExtendOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");

  const fetchSubscription = useCallback(async () => {
    if (!subscriptionId) return;

    try {
      setLoading(true);
      setError("");

      const response = await getSubscriptionById(subscriptionId);

      const data =
        response?.subscription ||
        response?.data?.subscription ||
        response?.data ||
        response;

      setSubscription(data);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to load subscription details."
      );
    } finally {
      setLoading(false);
    }
  }, [subscriptionId]);

  useEffect(() => {
    fetchSubscription();
  }, [fetchSubscription]);

  const handleExtend = async (days) => {
    if (!subscription) return;

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await extendSubscription(subscription.id, days);

      setExtendOpen(false);
      setSuccess(`Subscription extended by ${days} days.`);

      await fetchSubscription();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to extend subscription."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2 size={32} className="mx-auto animate-spin text-indigo-600" />
          <p className="mt-3 text-sm text-gray-500">
            Loading subscription details...
          </p>
        </div>
      </div>
    );
  }

  if (error && !subscription) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <AlertCircle className="mx-auto text-red-600" size={32} />
        <p className="mt-3 font-semibold text-gray-900">
          Subscription not found
        </p>
        <p className="mt-1 text-sm text-red-600">{error}</p>
        <Link
          href="/super-admin/subscriptions"
          className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
        >
          Back to Subscriptions
        </Link>
      </div>
    );
  }

  if (!subscription) return null;

  const institute = subscription.institute || {};
  const plan = subscription.plan || {};
  const payments = subscription.payments || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/super-admin/subscriptions"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600"
          >
            <ArrowLeft size={16} />
            Back to Subscriptions
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">
              Subscription Details
            </h1>
            <SubscriptionStatusBadge status={subscription.status} />
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Subscription ID: {subscription.id}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchSubscription}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={() => setExtendOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <CalendarPlus size={17} />
            Extend
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Subscription Amount</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {formatCurrency(subscription.amount)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Plan Duration</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {plan.durationDays ?? "—"} days
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Maximum Students</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {plan.maxStudents != null
              ? Number(plan.maxStudents).toLocaleString("en-IN")
              : "—"}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Auto Renewal</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {subscription.autoRenew ? "Enabled" : "Disabled"}
          </p>
        </div>
      </div>

      {/* Subscription and Institute */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
            <CreditCard size={20} className="text-indigo-600" />
            <h2 className="font-semibold text-gray-900">
              Subscription Information
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <InfoItem
              icon={CreditCard}
              label="Subscription ID"
              value={subscription.id}
            />

            <InfoItem
              icon={CreditCard}
              label="Status"
              value={subscription.status}
            />

            <InfoItem
              icon={CalendarDays}
              label="Start Date"
              value={formatDate(subscription.startDate)}
            />

            <InfoItem
              icon={CalendarDays}
              label="Expiry Date"
              value={formatDate(subscription.endDate)}
            />

            <InfoItem
              icon={IndianRupee}
              label="Subscription Amount"
              value={formatCurrency(subscription.amount)}
            />

            <InfoItem
              icon={Clock}
              label="Created On"
              value={formatDateTime(subscription.createdAt)}
            />
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
            <Building2 size={20} className="text-indigo-600" />
            <h2 className="font-semibold text-gray-900">
              Institute Information
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <InfoItem
              icon={Building2}
              label="Institute Name"
              value={institute.name}
            />

            <InfoItem
              icon={Building2}
              label="Institute Code"
              value={institute.instituteCode}
            />

            <InfoItem
              icon={Users}
              label="Institute Email"
              value={institute.email}
            />

            <InfoItem
              icon={Users}
              label="Institute Phone"
              value={institute.phone}
            />

            <InfoItem
              icon={Building2}
              label="Institute Status"
              value={institute.status}
            />

            <InfoItem
              icon={Building2}
              label="City"
              value={institute.city}
            />
          </div>

          {institute.id && (
            <Link
              href={`/super-admin/institutes/${institute.id}`}
              className="mt-5 inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View Institute Details →
            </Link>
          )}
        </section>
      </div>

      {/* Plan Information */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
          <CreditCard size={20} className="text-indigo-600" />
          <h2 className="font-semibold text-gray-900">Assigned Plan</h2>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <InfoItem
            icon={CreditCard}
            label="Plan Name"
            value={plan.name}
          />

          <InfoItem
            icon={CreditCard}
            label="Plan Slug"
            value={plan.slug}
          />

          <InfoItem
            icon={IndianRupee}
            label="Current Plan Price"
            value={formatCurrency(plan.price)}
          />

          <InfoItem
            icon={CalendarDays}
            label="Plan Duration"
            value={plan.durationDays ? `${plan.durationDays} days` : "—"}
          />
        </div>

        {plan.description && (
          <p className="mt-5 text-sm leading-6 text-gray-600">
            {plan.description}
          </p>
        )}
      </section>

      {/* Payment History */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900">
            Subscription Payment History
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Payments associated with this subscription.
          </p>
        </div>

        {payments.length === 0 ? (
          <div className="p-10 text-center">
            <CreditCard size={36} className="mx-auto text-gray-300" />
            <p className="mt-3 font-medium text-gray-700">
              No payment records found
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Transaction ID</th>
                  <th className="px-5 py-3 font-semibold">Amount</th>
                  <th className="px-5 py-3 font-semibold">Provider</th>
                  <th className="px-5 py-3 font-semibold">Payment Status</th>
                  <th className="px-5 py-3 font-semibold">Paid At</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {payment.transactionId || payment.paymentId || payment.orderId || "—"}
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-900">
                      {formatCurrency(payment.amount)}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {payment.provider || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          payment.status === "SUCCESS"
                            ? "bg-green-100 text-green-700"
                            : payment.status === "FAILED"
                              ? "bg-red-100 text-red-700"
                              : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDateTime(payment.paidAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ExtendSubscriptionModal
        open={extendOpen}
        onClose={() => {
          if (!submitting) setExtendOpen(false);
        }}
        onSubmit={handleExtend}
        subscription={subscription}
        submitting={submitting}
      />
    </div>
  );
}
