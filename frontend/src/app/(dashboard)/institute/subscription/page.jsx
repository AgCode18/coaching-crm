"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import instituteSubscriptionService from "@/services/instituteSubscriptionService";
import instituteSubscriptionPaymentService from "@/services/instituteSubscriptionPaymentService";

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), {
        once: true,
      });

      existingScript.addEventListener("error", () => resolve(false), {
        once: true,
      });

      return;
    }

    const script = document.createElement("script");

    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
};

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
};

const getStatusColor = (status) => {
  switch (status?.toUpperCase()) {
    case "ACTIVE":
    case "TRIAL":
    case "SUCCESS":
      return "bg-green-100 text-green-700";

    case "EXPIRED":
    case "FAILED":
    case "CANCELLED":
      return "bg-red-100 text-red-700";

    case "SUSPENDED":
      return "bg-orange-100 text-orange-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

const unwrapResponse = (response) => {
  return response?.data?.data ?? response?.data ?? response ?? {};
};

export default function InstituteSubscriptionPage() {
  const [subscription, setSubscription] = useState(null);
  const [history, setHistory] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [eligibility, setEligibility] = useState(null);

  const [loading, setLoading] = useState(true);
  const [renewing, setRenewing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [page, setPage] = useState(1);

  // FETCH SUBSCRIPTION DATA
  const fetchSubscriptionData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [currentResponse, historyResponse, eligibilityResponse] =
        await Promise.all([
          instituteSubscriptionService.getCurrentSubscription(),

          instituteSubscriptionService.getSubscriptionHistory({
            page,
            limit: 10,
          }),

          instituteSubscriptionService.getRenewalEligibility(),
        ]);

      const currentData = unwrapResponse(currentResponse);

      const historyData = unwrapResponse(historyResponse);

      const eligibilityData = unwrapResponse(eligibilityResponse);

      setSubscription(currentData?.subscription ?? currentData ?? null);

      setHistory(historyData?.subscriptions ?? []);

      setPagination(historyData?.pagination ?? null);

      setEligibility(eligibilityData);
    } catch (err) {
      setError(err?.message || "Unable to load subscription details.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchSubscriptionData();
  }, [fetchSubscriptionData]);

  // HANDLE RENEWAL PAYMENT
  const handleRenewal = async () => {
    if (!subscription?.id) {
      setError("Subscription information is not available.");
      return;
    }

    try {
      setRenewing(true);
      setError("");
      setMessage("");

      // Load Razorpay Checkout
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded || !window.Razorpay) {
        throw new Error("Unable to load Razorpay Checkout.");
      }

      // Create backend renewal order
      const orderResponse =
        await instituteSubscriptionPaymentService.createRenewalOrder(
          subscription.id,
        );

      const order = unwrapResponse(orderResponse);

      if (
        !order?.orderId ||
        !order?.amount ||
        !order?.keyId ||
        !order?.paymentRecordId
      ) {
        throw new Error("Invalid Razorpay order response.");
      }

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency || "INR",

        name: order.instituteName || "Coaching Institute",

        description: "Institute Subscription Renewal",

        order_id: order.orderId,

        handler: async (response) => {
          try {
            setRenewing(true);
            setError("");

            // Verify payment with backend
            const verifyResponse =
              await instituteSubscriptionPaymentService.verifyRenewalPayment({
                paymentRecordId: order.paymentRecordId,
                subscriptionId: subscription.id,

                razorpay_order_id: response.razorpay_order_id,

                razorpay_payment_id: response.razorpay_payment_id,

                razorpay_signature: response.razorpay_signature,
              });

            const verification = unwrapResponse(verifyResponse);

            if (verifyResponse?.success === false) {
              throw new Error(
                verifyResponse.message || "Payment verification failed.",
              );
            }

            setMessage(
              verification?.alreadyVerified
                ? "Your payment was already verified."
                : "Subscription renewed successfully!",
            );

            await fetchSubscriptionData();
          } catch (verifyError) {
            setError(
              verifyError?.message ||
                "Payment verification failed. Please contact support.",
            );
          } finally {
            setRenewing(false);
          }
        },

        modal: {
          ondismiss: () => {
            setRenewing(false);
          },
        },

        theme: {
          color: "#4F46E5",
        },
      };

      const razorpayCheckout = new window.Razorpay(options);

      // PAYMENT FAILED
      razorpayCheckout.on("payment.failed", async (response) => {
        try {
          await instituteSubscriptionPaymentService.markRenewalPaymentFailed({
            paymentRecordId: order.paymentRecordId,
          });
        } catch (failureError) {
          console.error("Failed to update payment status:", failureError);
        }

        setError(
          response?.error?.description || "Payment failed. Please try again.",
        );

        setRenewing(false);
      });

      razorpayCheckout.open();
    } catch (err) {
      setError(err?.message || "Unable to start renewal payment.");

      setRenewing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  const plan = subscription?.plan;

  const daysRemaining = Math.max(0, Number(subscription?.daysRemaining || 0));

  const totalDays = Number(plan?.durationDays || 0);

  const progress =
    totalDays > 0 ? Math.min(100, (daysRemaining / totalDays) * 100) : 0;

  const canRenew =
    eligibility?.eligible ??
    eligibility?.canRenew ??
    subscription?.canRenew ??
    false;

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Subscription & Renewal
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your institute subscription and payments.
          </p>
        </div>

        <button
          onClick={fetchSubscriptionData}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* ALERTS */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <XCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {message && (
        <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {message}
        </div>
      )}

      {/* CURRENT SUBSCRIPTION */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row">
          <div>
            <p className="text-sm text-gray-500">Current Subscription</p>

            <h2 className="mt-1 text-2xl font-bold text-gray-900">
              {plan?.name || "No Active Plan"}
            </h2>

            <span
              className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(
                subscription?.effectiveStatus || subscription?.status,
              )}`}
            >
              {subscription?.effectiveStatus ||
                subscription?.status ||
                "NOT SUBSCRIBED"}
            </span>
          </div>

          <div className="sm:text-right">
            <p className="text-sm text-gray-500">Plan Price</p>

            <p className="mt-1 text-3xl font-bold text-indigo-600">
              {formatCurrency(subscription?.amount ?? plan?.price)}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 border-t pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-gray-500">Start Date</p>

            <p className="mt-1 flex items-center gap-2 font-medium">
              <CalendarDays size={16} />
              {formatDate(subscription?.startDate)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Expiry Date</p>

            <p className="mt-1 flex items-center gap-2 font-medium">
              <CalendarDays size={16} />
              {formatDate(subscription?.endDate)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Days Remaining</p>

            <p className="mt-1 flex items-center gap-2 font-medium">
              <Clock size={16} />
              {daysRemaining} Days
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Maximum Students</p>

            <p className="mt-1 font-medium">{plan?.maxStudents ?? "N/A"}</p>
          </div>
        </div>

        {/* PROGRESS */}
        {totalDays > 0 && (
          <div className="mt-6">
            <div className="mb-2 flex justify-between text-xs text-gray-500">
              <span>Subscription Duration</span>

              <span>{Math.round(progress)}% remaining</span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* RENEWAL */}
        <div className="mt-6 flex flex-col justify-between gap-4 rounded-lg bg-gray-50 p-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold text-gray-900">
              Renew Your Subscription
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Continue using all institute features without interruption.
            </p>
          </div>

          <button
            onClick={handleRenewal}
            disabled={!canRenew || renewing || !subscription?.id}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {renewing ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CreditCard size={17} />
                Renew Now
              </>
            )}
          </button>
        </div>

        {!canRenew && (
          <p className="mt-3 text-xs text-orange-600">
            Subscription renewal is currently unavailable. Please contact
            support.
          </p>
        )}
      </div>

      {/* SECURITY INFORMATION */}
      <div className="flex gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
        <ShieldCheck className="shrink-0 text-blue-600" size={22} />

        <div>
          <h3 className="font-semibold text-blue-900">Secure Payments</h3>

          <p className="mt-1 text-sm text-blue-700">
            Payments are processed through Razorpay's secure checkout. Your card
            and banking credentials are handled by Razorpay.
          </p>
        </div>
      </div>

      {/* SUBSCRIPTION HISTORY */}
      <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <div className="border-b p-5">
          <h2 className="text-lg font-bold text-gray-900">
            Subscription History
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Previous subscription records.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-5 py-3">Plan</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Start Date</th>
                <th className="px-5 py-3">End Date</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {history.length > 0 ? (
                history.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-4 font-medium">
                      {item.plan?.name || "Plan"}
                    </td>

                    <td className="px-5 py-4">{formatCurrency(item.amount)}</td>

                    <td className="px-5 py-4">{formatDate(item.startDate)}</td>

                    <td className="px-5 py-4">{formatDate(item.endDate)}</td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(
                          item.effectiveStatus || item.status,
                        )}`}
                      >
                        {item.effectiveStatus || item.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="5"
                    className="px-5 py-10 text-center text-gray-500"
                  >
                    No subscription history found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t p-4">
            <p className="text-sm text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>

            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
              >
                Previous
              </button>

              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
