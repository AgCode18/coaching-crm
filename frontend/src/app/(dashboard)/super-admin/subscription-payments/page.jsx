"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  RefreshCw,
  Plus,
  Eye,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  IndianRupee,
  Clock,
  XCircle,
} from "lucide-react";

import {
  getSubscriptionPayments,
  createSubscriptionPaymentOrder,
  verifySubscriptionPayment,
  markSubscriptionPaymentFailed,
} from "@/services/superAdminSubscriptionPaymentService";

import { getSubscriptions } from "@/services/superAdminSubscriptionService";

import PaymentStatusBadge from "@/components/subscription-payments/PaymentStatusBadge";
import CreatePaymentOrderModal from "@/components/subscription-payments/CreatePaymentOrderModal";

const LIMIT = 10;

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function SubscriptionPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);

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

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: LIMIT,
        search: search.trim(),
      };

      if (status !== "ALL") params.status = status;

      const response = await getSubscriptionPayments(params);
      const data = response?.data || response;

      const list = Array.isArray(data)
        ? data
        : data?.payments || data?.data?.payments || [];

      setPayments(list);

      const pagination = data?.pagination || data?.data?.pagination || {};

      setTotalPages(Math.max(1, Number(pagination.totalPages || 1)));
      setTotalRecords(
        Number(
          pagination.total ??
            pagination.totalRecords ??
            data?.total ??
            list.length,
        ),
      );
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to load subscription payments.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  const fetchSubscriptions = useCallback(async () => {
    try {
      const response = await getSubscriptions({
        page: 1,
        limit: 1000,
      });

      const data = response?.data || response;

      setSubscriptions(
        Array.isArray(data)
          ? data
          : data?.subscriptions || data?.data?.subscriptions || [],
      );
    } catch {
      setError("Unable to load subscriptions for order creation.");
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const handleCreateOrder = async ({ subscriptionId }) => {
    let paymentRecordId = null;

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error("Unable to load Razorpay Checkout.");
      }

      const response = await createSubscriptionPaymentOrder({
        subscriptionId,
      });

      const result = response?.data || response;

      const order = result.order || result.razorpayOrder || result;
      const paymentRecord =
        result.subscriptionPayment ||
        result.payment ||
        result.paymentRecord ||
        {};

      paymentRecordId = paymentRecord.id || result.paymentRecordId || null;

      const key = result.keyId || result.key || result.razorpayKeyId;

      if (!key || !order?.id) {
        throw new Error(
          "Razorpay order response is incomplete. Check the backend response fields.",
        );
      }

      setCreateOpen(false);

      const options = {
        key,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "Coaching CRM",
        description: "Institute Subscription Payment",
        order_id: order.id,

        handler: async (razorpayResponse) => {
          try {
            setError("");

            await verifySubscriptionPayment({
              ...razorpayResponse,
              paymentRecordId,
              subscriptionId,
            });

            setSuccess("Subscription payment verified successfully.");
            await fetchPayments();
          } catch (verifyError) {
            setError(
              verifyError?.response?.data?.message ||
                "Payment verification failed. Contact support before retrying.",
            );
            await fetchPayments();
          }
        },

        modal: {
          ondismiss: async () => {
            if (paymentRecordId) {
              try {
                await markSubscriptionPaymentFailed({
                  paymentRecordId,
                  reason: "Checkout closed by user",
                });
                await fetchPayments();
              } catch {
                // The payment may still be pending; refresh the list.
                await fetchPayments();
              }
            }
          },
        },

        theme: {
          color: "#4f46e5",
        },
      };

      const checkout = new window.Razorpay(options);

      checkout.on("payment.failed", async (event) => {
        try {
          await markSubscriptionPaymentFailed({
            paymentRecordId,
            reason:
              event?.error?.description ||
              event?.error?.reason ||
              "Razorpay payment failed",
          });
        } catch {
          // Preserve the original checkout failure message.
        }

        setError(event?.error?.description || "Razorpay payment failed.");

        await fetchPayments();
      });

      checkout.open();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to create Razorpay order.",
      );
      await fetchPayments();
    } finally {
      setSubmitting(false);
    }
  };

  const successPayments = payments.filter(
    (payment) => payment.status === "SUCCESS",
  ).length;

  const failedPayments = payments.filter(
    (payment) => payment.status === "FAILED",
  ).length;

  const pendingPayments = payments.filter(
    (payment) => payment.status === "PENDING" || payment.status === "CREATED",
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Subscription Payments
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Track and manage institute subscription payments collected through
            Razorpay.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchPayments}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={18} />
            Create Payment Order
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Payments</p>
              <h3 className="mt-2 text-2xl font-bold text-gray-900">
                {totalRecords}
              </h3>
            </div>
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <CreditCard size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Successful (Current Page)</p>
              <h3 className="mt-2 text-2xl font-bold text-green-600">
                {successPayments}
              </h3>
            </div>
            <div className="rounded-xl bg-green-50 p-3 text-green-600">
              <CheckCircle2 size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Pending (Current Page)</p>
              <h3 className="mt-2 text-2xl font-bold text-yellow-600">
                {pendingPayments}
              </h3>
            </div>
            <div className="rounded-xl bg-yellow-50 p-3 text-yellow-600">
              <Clock size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Failed (Current Page)</p>
              <h3 className="mt-2 text-2xl font-bold text-red-600">
                {failedPayments}
              </h3>
            </div>
            <div className="rounded-xl bg-red-50 p-3 text-red-600">
              <XCircle size={22} />
            </div>
          </div>
        </div>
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
            placeholder="Search institute, order ID or transaction ID..."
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
          <option value="CREATED">Created</option>
          <option value="PENDING">Pending</option>
          <option value="SUCCESS">Success</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>
      </div>

      {/* Payments table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">Payment Transactions</h2>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={30} className="animate-spin text-indigo-600" />
          </div>
        ) : payments.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <CreditCard size={36} className="mx-auto text-gray-300" />
            <p className="mt-3 font-semibold text-gray-800">
              No payment records found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Payment transactions will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Institute</th>
                  <th className="px-5 py-3 font-semibold">Transaction</th>
                  <th className="px-5 py-3 font-semibold">Amount</th>
                  <th className="px-5 py-3 font-semibold">Provider</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">
                        {payment.institute?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {payment.institute?.instituteCode || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="max-w-[180px] truncate font-medium text-gray-900">
                        {payment.transactionId || payment.paymentId || "—"}
                      </p>
                      <p className="mt-1 max-w-[180px] truncate text-xs text-gray-500">
                        Order: {payment.orderId || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-semibold text-gray-900">
                      {formatCurrency(payment.amount)}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {payment.provider || "RAZORPAY"}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(payment.paidAt || payment.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <PaymentStatusBadge status={payment.status} />
                    </td>

                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/super-admin/subscription-payments/${payment.id}`}
                        title="View payment details"
                        className="inline-flex rounded-lg border border-gray-200 p-2 text-gray-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                      >
                        <Eye size={16} />
                      </Link>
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
                onClick={() =>
                  setPage((value) => Math.min(totalPages, value + 1))
                }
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

      <CreatePaymentOrderModal
        open={createOpen}
        onClose={() => {
          if (!submitting) setCreateOpen(false);
        }}
        onSubmit={handleCreateOrder}
        subscriptions={subscriptions}
        submitting={submitting}
      />
    </div>
  );
}
