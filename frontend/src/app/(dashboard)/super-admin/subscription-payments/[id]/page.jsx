"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  RefreshCw,
  CreditCard,
  Building2,
  CalendarDays,
  IndianRupee,
  Hash,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { getSubscriptionPaymentById } from "@/services/superAdminSubscriptionPaymentService";
import PaymentStatusBadge from "@/components/subscription-payments/PaymentStatusBadge";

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

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-gray-100 p-2 text-gray-600">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <p className="mt-1 break-all text-sm font-semibold text-gray-900">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

export default function SubscriptionPaymentDetailsPage() {
  const params = useParams();
  const paymentId = params?.id;

  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPayment = useCallback(async () => {
    if (!paymentId) return;

    try {
      setLoading(true);
      setError("");

      const response = await getSubscriptionPaymentById(paymentId);

      const data =
        response?.payment ||
        response?.subscriptionPayment ||
        response?.data?.payment ||
        response?.data?.subscriptionPayment ||
        response?.data ||
        response;

      setPayment(data);
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to load payment details.",
      );
    } finally {
      setLoading(false);
    }
  }, [paymentId]);

  useEffect(() => {
    fetchPayment();
  }, [fetchPayment]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2 size={32} className="mx-auto animate-spin text-indigo-600" />
          <p className="mt-3 text-sm text-gray-500">
            Loading payment details...
          </p>
        </div>
      </div>
    );
  }

  if (error && !payment) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <AlertCircle size={32} className="mx-auto text-red-600" />
        <h2 className="mt-3 font-semibold text-gray-900">Payment not found</h2>
        <p className="mt-1 text-sm text-red-600">{error}</p>
        <Link
          href="/super-admin/subscription-payments"
          className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
        >
          Back to Payments
        </Link>
      </div>
    );
  }

  if (!payment) return null;

  const institute = payment.institute || {};
  const subscription = payment.subscription || {};
  const plan = subscription.plan || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/super-admin/subscription-payments"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600"
          >
            <ArrowLeft size={16} />
            Back to Payments
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">
              Payment Details
            </h1>
            <PaymentStatusBadge status={payment.status} />
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Payment Record ID: {payment.id}
          </p>
        </div>

        <button
          onClick={fetchPayment}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Amount summary */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-gray-500">Payment Amount</p>
        <h2 className="mt-2 text-3xl font-bold text-gray-900">
          {formatCurrency(payment.amount)}
        </h2>
        <div className="mt-3">
          <PaymentStatusBadge status={payment.status} />
        </div>
      </div>

      {/* Payment information */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
          <CreditCard size={20} className="text-indigo-600" />
          <h2 className="font-semibold text-gray-900">
            Transaction Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          <InfoItem icon={Hash} label="Payment Record ID" value={payment.id} />

          <InfoItem
            icon={Hash}
            label="Razorpay Order ID"
            value={payment.orderId}
          />

          <InfoItem
            icon={Hash}
            label="Razorpay Payment ID"
            value={payment.paymentId}
          />

          <InfoItem
            icon={Hash}
            label="Transaction ID"
            value={payment.transactionId}
          />

          <InfoItem
            icon={IndianRupee}
            label="Amount"
            value={formatCurrency(payment.amount)}
          />

          <InfoItem
            icon={CreditCard}
            label="Currency"
            value={payment.currency || "INR"}
          />

          <InfoItem
            icon={CreditCard}
            label="Provider"
            value={payment.provider || "RAZORPAY"}
          />

          <InfoItem
            icon={CalendarDays}
            label="Created At"
            value={formatDate(payment.createdAt)}
          />

          <InfoItem
            icon={CalendarDays}
            label="Paid At"
            value={formatDate(payment.paidAt)}
          />
        </div>
      </section>

      {/* Institute information */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
          <Building2 size={20} className="text-indigo-600" />
          <h2 className="font-semibold text-gray-900">Institute Information</h2>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          <InfoItem
            icon={Building2}
            label="Institute Name"
            value={institute.name}
          />

          <InfoItem
            icon={Hash}
            label="Institute Code"
            value={institute.instituteCode}
          />

          <InfoItem
            icon={Building2}
            label="Institute Email"
            value={institute.email}
          />
        </div>

        {institute.id && (
          <Link
            href={`/super-admin/institutes/${institute.id}`}
            className="mt-5 inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View Institute →
          </Link>
        )}
      </section>

      {/* Subscription information */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
          <CreditCard size={20} className="text-indigo-600" />
          <h2 className="font-semibold text-gray-900">Related Subscription</h2>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          <InfoItem
            icon={Hash}
            label="Subscription ID"
            value={subscription.id}
          />

          <InfoItem icon={CreditCard} label="Plan" value={plan.name} />

          <InfoItem
            icon={CalendarDays}
            label="Subscription Start"
            value={formatDate(subscription.startDate)}
          />

          <InfoItem
            icon={CalendarDays}
            label="Subscription Expiry"
            value={formatDate(subscription.endDate)}
          />
        </div>

        {subscription.id && (
          <Link
            href={`/super-admin/subscriptions/${subscription.id}`}
            className="mt-5 inline-flex text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View Subscription →
          </Link>
        )}
      </section>
    </div>
  );
}
