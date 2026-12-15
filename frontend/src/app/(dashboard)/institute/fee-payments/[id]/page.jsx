"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  RefreshCw,
  Receipt,
  Printer,
  User,
  Phone,
  Mail,
  BookOpen,
  CalendarDays,
  IndianRupee,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  FileText,
  Wallet,
  Hash,
} from "lucide-react";

import instituteFeePaymentService from "@/services/instituteFeePaymentService";

function extractData(response) {
  return response?.data ?? response;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(value) {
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
}

const STATUS_STYLES = {
  SUCCESS: "bg-green-50 text-green-700",
  PENDING: "bg-yellow-50 text-yellow-700",
  FAILED: "bg-red-50 text-red-700",
  REFUNDED: "bg-purple-50 text-purple-700",
};

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        STATUS_STYLES[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status ? status.charAt(0) + status.slice(1).toLowerCase() : "Unknown"}
    </span>
  );
}

function InfoItem({ label, value, icon: Icon }) {
  return (
    <div className="flex items-start gap-3">
      {Icon && (
        <div className="rounded-lg bg-gray-100 p-2 text-gray-500">
          <Icon size={17} />
        </div>
      )}

      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-gray-900">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

export default function InstitutePaymentDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const paymentId = params?.id;

  const [payment, setPayment] = useState(null);
  const [receiptData, setReceiptData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPayment = useCallback(async () => {
    if (!paymentId) return;

    try {
      setLoading(true);
      setError("");

      const response =
        await instituteFeePaymentService.getPaymentById(paymentId);

      const data = extractData(response);

      setPayment(data?.payment || data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load payment details.",
      );
    } finally {
      setLoading(false);
    }
  }, [paymentId]);

  const fetchReceipt = useCallback(async () => {
    if (!paymentId) return;

    try {
      const response =
        await instituteFeePaymentService.getPaymentReceipt(paymentId);

      const data = extractData(response);

      setReceiptData(data?.receipt || data);
    } catch {
      setReceiptData(null);
    }
  }, [paymentId]);

  useEffect(() => {
    fetchPayment();
    fetchReceipt();
  }, [fetchPayment, fetchReceipt]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center gap-3 text-gray-500">
        <RefreshCw size={20} className="animate-spin" />
        Loading payment details...
      </div>
    );
  }

  if (error || !payment) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
        <AlertCircle size={38} className="mx-auto text-red-500" />

        <p className="mt-3 font-semibold text-gray-900">
          Unable to load payment
        </p>

        <p className="mt-1 text-sm text-gray-500">
          {error || "Payment record not found."}
        </p>

        <div className="mt-5 flex justify-center gap-3">
          <button
            onClick={() => router.back()}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm"
          >
            Go Back
          </button>

          <button
            onClick={fetchPayment}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const student = payment.student || {};
  const studentFee = payment.studentFee || {};
  const institute = receiptData?.institute || payment.institute || {};

  const receiptNumber =
    payment.receiptNumber || receiptData?.receiptNumber || `PAY-${payment.id}`;

  const paymentDate = payment.paidAt || payment.createdAt;

  const paymentMethod = (payment.paymentMethod || "—").replaceAll("_", " ");

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <Link
            href="/institute/fee-payments"
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
          >
            <ArrowLeft size={16} />
            Back to Fee Collection
          </Link>

          <h1 className="text-2xl font-bold text-gray-900">Payment Details</h1>

          <p className="mt-1 text-sm text-gray-500">
            Transaction #{payment.id}
          </p>
        </div>

        <button
          onClick={handlePrint}
          disabled={payment.status !== "SUCCESS"}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Printer size={17} />
          Print Receipt
        </button>
      </div>

      {/* Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 print:hidden">
        <div className="flex items-center gap-3">
          <div
            className={`rounded-full p-3 ${
              payment.status === "SUCCESS"
                ? "bg-green-50 text-green-600"
                : payment.status === "FAILED"
                  ? "bg-red-50 text-red-600"
                  : "bg-yellow-50 text-yellow-600"
            }`}
          >
            {payment.status === "SUCCESS" ? (
              <CheckCircle2 size={23} />
            ) : (
              <AlertCircle size={23} />
            )}
          </div>

          <div>
            <p className="font-semibold text-gray-900">
              Payment {payment.status || "Unknown"}
            </p>

            <p className="mt-1 text-xs text-gray-500">
              {formatDateTime(paymentDate)}
            </p>
          </div>
        </div>

        <StatusBadge status={payment.status} />
      </div>

      {/* Receipt */}
      <div
        id="payment-receipt"
        className="mx-auto max-w-4xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10 print:max-w-full print:border-0 print:p-0 print:shadow-none"
      >
        {/* Receipt Header */}
        <div className="flex flex-wrap items-start justify-between gap-5 border-b-2 border-dashed border-gray-200 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-blue-600 p-2 text-white">
                <Receipt size={23} />
              </div>

              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {institute.name || "Institute"}
                </h2>

                <p className="text-xs text-gray-500">
                  Official Payment Receipt
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-1 text-sm text-gray-500">
              {institute.address && <p>{institute.address}</p>}

              {(institute.city || institute.state) && (
                <p>
                  {[institute.city, institute.state].filter(Boolean).join(", ")}
                </p>
              )}

              {institute.phone && <p>Phone: {institute.phone}</p>}
              {institute.email && <p>Email: {institute.email}</p>}
            </div>
          </div>

          <div className="min-w-[180px] text-left sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Receipt Number
            </p>

            <p className="mt-1 text-lg font-bold text-gray-900">
              {receiptNumber}
            </p>

            <div className="mt-3">
              <StatusBadge status={payment.status} />
            </div>
          </div>
        </div>

        {/* Amount */}
        <div className="py-8 text-center">
          <p className="text-sm text-gray-500">Amount Received</p>

          <h3 className="mt-2 text-4xl font-bold text-gray-900">
            {formatCurrency(payment.amount)}
          </h3>

          {payment.status === "SUCCESS" && (
            <p className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-green-600">
              <CheckCircle2 size={16} />
              Payment Received Successfully
            </p>
          )}
        </div>

        {/* Student Details */}
        <div className="rounded-xl bg-gray-50 p-5">
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-500">
            Student Information
          </h3>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <InfoItem label="Student Name" value={student.name} icon={User} />

            <InfoItem
              label="Admission Number"
              value={student.admissionNumber}
              icon={Hash}
            />

            <InfoItem label="Phone Number" value={student.phone} icon={Phone} />

            <InfoItem label="Email Address" value={student.email} icon={Mail} />

            <InfoItem
              label="Course"
              value={student.course?.name}
              icon={BookOpen}
            />

            <InfoItem label="Batch" value={student.batch?.name} />
          </div>
        </div>

        {/* Payment Details */}
        <div className="mt-6">
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-500">
            Payment Information
          </h3>

          <div className="overflow-hidden rounded-xl border border-gray-200">
            <div className="grid grid-cols-1 divide-y divide-gray-100 sm:grid-cols-2 sm:divide-y-0">
              <div className="space-y-5 p-5 sm:border-r sm:border-gray-100">
                <InfoItem
                  label="Fee Title"
                  value={studentFee.feeTitle || payment.feeTitle}
                  icon={FileText}
                />

                <InfoItem
                  label="Payment Method"
                  value={paymentMethod}
                  icon={CreditCard}
                />

                <InfoItem
                  label="Transaction ID"
                  value={payment.transactionId}
                  icon={Hash}
                />
              </div>

              <div className="space-y-5 p-5">
                <InfoItem
                  label="Payment Date"
                  value={formatDate(paymentDate)}
                  icon={CalendarDays}
                />

                <InfoItem
                  label="Receipt Number"
                  value={receiptNumber}
                  icon={Receipt}
                />

                <InfoItem
                  label="Collected By"
                  value={payment.collectedBy?.name}
                  icon={User}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        {payment.notes && (
          <div className="mt-6 rounded-xl border border-gray-200 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Payment Notes
            </p>

            <p className="mt-2 text-sm text-gray-700">{payment.notes}</p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 border-t-2 border-dashed border-gray-200 pt-6 text-center">
          <p className="text-sm font-semibold text-gray-800">
            Thank you for your payment!
          </p>

          <p className="mt-2 text-xs text-gray-500">
            This is a computer-generated receipt.
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Receipt generated on {formatDateTime(new Date())}
          </p>
        </div>
      </div>

      {/* Quick Information */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 print:hidden">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="flex items-center gap-2 text-gray-500">
            <Wallet size={18} />
            <span className="text-xs">Payment Amount</span>
          </div>

          <p className="mt-2 text-xl font-bold text-gray-900">
            {formatCurrency(payment.amount)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="flex items-center gap-2 text-gray-500">
            <CreditCard size={18} />
            <span className="text-xs">Payment Method</span>
          </div>

          <p className="mt-2 text-xl font-bold capitalize text-gray-900">
            {paymentMethod.toLowerCase()}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="flex items-center gap-2 text-gray-500">
            <CalendarDays size={18} />
            <span className="text-xs">Payment Date</span>
          </div>

          <p className="mt-2 text-base font-bold text-gray-900">
            {formatDate(paymentDate)}
          </p>
        </div>
      </div>
    </div>
  );
}
