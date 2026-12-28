"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  RefreshCw,
  IndianRupee,
  Wallet,
  CheckCircle2,
  Clock,
  X,
  Eye,
  ChevronLeft,
  ChevronRight,
  Filter,
  CreditCard,
  Smartphone,
  Banknote,
  AlertCircle,
} from "lucide-react";

import instituteFeePaymentService from "@/services/instituteFeePaymentService";
import instituteFeeService from "@/services/instituteFeeService";
import instituteOnlineFeePaymentService from "@/services/instituteOnlineFeePaymentService";

const PAGE_SIZE = 10;

const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CHEQUE", label: "Cheque" },
];

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "SUCCESS", label: "Success" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
];

const STATUS_STYLES = {
  SUCCESS: "bg-green-50 text-green-700",
  PENDING: "bg-yellow-50 text-yellow-700",
  FAILED: "bg-red-50 text-red-700",
  REFUNDED: "bg-purple-50 text-purple-700",
};

function extractData(response) {
  return response?.data?.data ?? response?.data ?? response ?? {};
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
    month: "short",
    year: "numeric",
  });
}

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

function SummaryCard({ title, value, subtitle, icon: Icon, color }) {
  const styles = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    yellow: "bg-yellow-50 text-yellow-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{title}</p>

        <div className={`rounded-lg p-2 ${styles[color]}`}>
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>

      {subtitle && <p className="mt-1 text-xs text-gray-500">{subtitle}</p>}
    </div>
  );
}

// -----------------------------------------------------
// RAZORPAY SCRIPT
// -----------------------------------------------------

function loadRazorpayScript() {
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
}

// -----------------------------------------------------
// COLLECT PAYMENT MODAL
// -----------------------------------------------------

function CollectPaymentModal({ open, onClose, onCollected }) {
  const [fees, setFees] = useState([]);
  const [loadingFees, setLoadingFees] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    studentFeeId: "",
    amount: "",
    paymentMethod: "CASH",
    transactionId: "",
    notes: "",
  });

  const loadPendingFees = useCallback(async () => {
    try {
      setLoadingFees(true);
      setError("");

      const response = await instituteFeeService.getFees({
        page: 1,
        limit: 500,
        status: "PENDING,PARTIAL,OVERDUE",
      });

      const data = extractData(response);

      const records = Array.isArray(data)
        ? data
        : data?.fees || data?.items || [];

      setFees(
        records.filter(
          (fee) => Number(fee.pendingAmount) > 0 && fee.status !== "PAID",
        ),
      );
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load pending fees.");

      setFees([]);
    } finally {
      setLoadingFees(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;

    setError("");
    setSuccess("");

    setForm({
      studentFeeId: "",
      amount: "",
      paymentMethod: "CASH",
      transactionId: "",
      notes: "",
    });

    loadPendingFees();
  }, [open, loadPendingFees]);

  const selectedFee = useMemo(
    () => fees.find((fee) => String(fee.id) === String(form.studentFeeId)),
    [fees, form.studentFeeId],
  );

  const pendingAmount = Number(selectedFee?.pendingAmount) || 0;

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // ---------------------------------------------------
  // MANUAL PAYMENT
  // ---------------------------------------------------

  const handleManualPayment = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const amount = Number(form.amount);

    if (!selectedFee) {
      setError("Please select a student fee.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Payment amount must be greater than zero.");
      return;
    }

    if (amount > pendingAmount) {
      setError("Payment cannot exceed the pending amount.");
      return;
    }

    if (form.paymentMethod !== "CASH" && !form.transactionId.trim()) {
      setError("Transaction or reference ID is required.");
      return;
    }

    try {
      setSaving(true);

      await instituteFeePaymentService.createPayment({
        studentFeeId: Number(selectedFee.id),
        studentId: Number(selectedFee.studentId),
        amount,
        paymentMethod: form.paymentMethod,
        transactionId: form.transactionId.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });

      setSuccess("Payment collected successfully.");

      await onCollected();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to collect payment.");
    } finally {
      setSaving(false);
    }
  };

  // ---------------------------------------------------
  // RAZORPAY PAYMENT
  // ---------------------------------------------------

  const handleOnlinePayment = async () => {
    setError("");
    setSuccess("");

    const amount = Number(form.amount);

    if (!selectedFee) {
      setError("Please select a student fee.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid payment amount.");
      return;
    }

    if (amount > pendingAmount) {
      setError("Payment cannot exceed the pending amount.");
      return;
    }

    try {
      setSaving(true);

      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded || !window.Razorpay) {
        throw new Error("Unable to load Razorpay checkout. Please try again.");
      }

      const response =
        await instituteOnlineFeePaymentService.createOnlineFeePaymentOrder({
          studentFeeId: Number(selectedFee.id),
          amount,
        });

      const orderData = extractData(response);

      if (
        !orderData.orderId ||
        !orderData.keyId ||
        !orderData.paymentRecordId
      ) {
        throw new Error(
          orderData.message || "Invalid Razorpay order response.",
        );
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: orderData.instituteName || "Institute",
        description: `Fee payment - ${
          orderData.feeTitle || selectedFee.feeTitle || "Student Fee"
        }`,
        order_id: orderData.orderId,

        prefill: {
          name: orderData.studentName || selectedFee.student?.name || "",
        },

        notes: {
          paymentRecordId: String(orderData.paymentRecordId),
          studentFeeId: String(selectedFee.id),
        },

        theme: {
          color: "#2563eb",
        },

        handler: async (razorpayResponse) => {
          try {
            const verifyResponse =
              await instituteOnlineFeePaymentService.verifyOnlineFeePayment({
                paymentRecordId: orderData.paymentRecordId,
                razorpay_order_id: razorpayResponse.razorpay_order_id,
                razorpay_payment_id: razorpayResponse.razorpay_payment_id,
                razorpay_signature: razorpayResponse.razorpay_signature,
              });

            const verification = extractData(verifyResponse);

            if (verification.success === false) {
              throw new Error(
                verification.message || "Payment verification failed.",
              );
            }

            setSuccess("Online fee payment verified successfully.");

            await onCollected();
            onClose();
          } catch (err) {
            setError(
              err.response?.data?.message ||
                err.message ||
                "Payment verification failed. Please refresh payment records before retrying.",
            );

            await onCollected();
          } finally {
            setSaving(false);
          }
        },

        modal: {
          ondismiss: () => {
            setSaving(false);
            setError(
              "Payment window closed. If payment was completed, refresh the records before trying again.",
            );
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", async (response) => {
        setSaving(true);

        try {
          await instituteOnlineFeePaymentService.markOnlineFeePaymentFailed({
            paymentRecordId: orderData.paymentRecordId,
          });

          setError(
            response?.error?.description || "Payment failed. Please try again.",
          );
        } catch (error) {
          setError(
            error.response?.data?.message ||
              "Payment failed. Payment status could not be updated. Please refresh records.",
          );
        } finally {
          setSaving(false);
          await onCollected();
        }
      });

      razorpay.open();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to start online payment.",
      );

      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Collect Fee Payment
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Collect cash or accept online Razorpay payments.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleManualPayment} className="space-y-4 p-6">
          {error && (
            <div className="flex gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <div>
                <p>{error}</p>
                {error.toLowerCase().includes("razorpay gateway") && (
                  <Link href="/institute/settings" className="mt-2 inline-block font-semibold underline">
                    Open Settings, then select Fees to configure Razorpay
                  </Link>
                )}
              </div>
            </div>
          )}

          {success && (
            <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Select Student Fee *
            </label>

            <select
              required
              value={form.studentFeeId}
              onChange={(e) => {
                const selected = fees.find(
                  (fee) => String(fee.id) === e.target.value,
                );

                setForm((prev) => ({
                  ...prev,
                  studentFeeId: e.target.value,
                  amount: selected ? String(selected.pendingAmount) : "",
                }));
              }}
              disabled={loadingFees || saving}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="">
                {loadingFees ? "Loading pending fees..." : "Select student fee"}
              </option>

              {fees.map((fee) => (
                <option key={fee.id} value={fee.id}>
                  {fee.student?.name || fee.studentName || "Student"} —{" "}
                  {fee.feeTitle || "Fee"} — Pending:{" "}
                  {formatCurrency(fee.pendingAmount)}
                </option>
              ))}
            </select>

            {!loadingFees && fees.length === 0 && (
              <p className="mt-2 text-xs text-gray-500">
                No pending fee records available.
              </p>
            )}
          </div>

          {selectedFee && (
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-blue-600">Student</p>

                  <p className="mt-1 font-semibold text-blue-950">
                    {selectedFee.student?.name ||
                      selectedFee.studentName ||
                      "Student"}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-blue-600">Pending Amount</p>

                  <p className="mt-1 text-lg font-bold text-blue-950">
                    {formatCurrency(pendingAmount)}
                  </p>
                </div>
              </div>

              <div className="mt-3 border-t border-blue-100 pt-3">
                <p className="text-xs text-blue-600">Fee Title</p>

                <p className="mt-1 text-sm font-medium text-blue-950">
                  {selectedFee.feeTitle || "Student Fee"}
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Payment Amount (₹) *
            </label>

            <input
              required
              type="number"
              min="0.01"
              max={pendingAmount || undefined}
              step="0.01"
              value={form.amount}
              disabled={saving}
              onChange={(e) => updateField("amount", e.target.value)}
              placeholder="Enter amount"
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />

            {selectedFee && (
              <button
                type="button"
                disabled={saving}
                onClick={() => updateField("amount", String(pendingAmount))}
                className="mt-2 text-xs font-semibold text-blue-600 hover:underline"
              >
                Collect full pending amount
              </button>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Manual Payment Method *
            </label>

            <select
              value={form.paymentMethod}
              disabled={saving}
              onChange={(e) => updateField("paymentMethod", e.target.value)}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </div>

          {form.paymentMethod !== "CASH" && (
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Transaction / Reference ID *
              </label>

              <input
                required
                value={form.transactionId}
                disabled={saving}
                onChange={(e) => updateField("transactionId", e.target.value)}
                placeholder="Enter transaction reference"
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Notes
            </label>

            <textarea
              rows={3}
              value={form.notes}
              disabled={saving}
              onChange={(e) => updateField("notes", e.target.value)}
              placeholder="Optional payment notes..."
              className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-3 border-t border-gray-100 pt-4">
            <button
              type="submit"
              disabled={
                saving || loadingFees || !selectedFee || fees.length === 0
              }
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Banknote size={17} />
              )}
              Collect Manual Payment
            </button>

            <button
              type="button"
              onClick={handleOnlinePayment}
              disabled={
                saving || loadingFees || !selectedFee || fees.length === 0
              }
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
            >
              {saving ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Smartphone size={17} />
              )}
              Pay Online with Razorpay
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// -----------------------------------------------------
// MAIN FEE PAYMENTS PAGE
// -----------------------------------------------------

export default function InstituteFeePaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
  });

  const [showCollectModal, setShowCollectModal] = useState(false);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [paymentResponse, summaryResponse] = await Promise.all([
        instituteFeePaymentService.getPayments({
          page,
          limit: PAGE_SIZE,
          search: search.trim() || undefined,
          status: status || undefined,
        }),
        instituteFeePaymentService.getPaymentSummary(),
      ]);

      const paymentData = extractData(paymentResponse);
      const summaryData = extractData(summaryResponse);

      setPayments(
        Array.isArray(paymentData)
          ? paymentData
          : paymentData?.payments || paymentData?.items || [],
      );

      setPagination(
        paymentResponse?.pagination || paymentData?.pagination || {
          total: Array.isArray(paymentData) ? paymentData.length : 0,
          totalPages: 1,
        },
      );

      setSummary(summaryData?.summary || summaryData || {});
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load payment records.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const totalRecords = Number(pagination.total) || 0;
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);

  const summaryCards = [
    {
      title: "Total Collection",
      value: formatCurrency(
        summary.totalCollected ??
          summary.totalAmount ??
          summary.totalPaymentsAmount ??
          0,
      ),
      subtitle: "Successful payments",
      icon: Wallet,
      color: "green",
    },
    {
      title: "Today's Collection",
      value: formatCurrency(
        summary.todayCollection ?? summary.todayAmount ?? 0,
      ),
      subtitle: "Collected today",
      icon: IndianRupee,
      color: "blue",
    },
    {
      title: "Successful Payments",
      value: summary.successCount ?? summary.totalSuccessful ?? summary.totalPayments ?? 0,
      subtitle: "Completed transactions",
      icon: CheckCircle2,
      color: "green",
    },
    {
      title: "Pending Payments",
      value: summary.pendingCount ?? summary.totalPending ?? 0,
      subtitle: "Awaiting confirmation",
      icon: Clock,
      color: "yellow",
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fee Collection</h1>

          <p className="mt-1 text-sm text-gray-500">
            Collect student fees manually or through online Razorpay payments.
          </p>
        </div>

        <button
          onClick={() => setShowCollectModal(true)}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Collect Payment
        </button>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}

          <button onClick={fetchPayments} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <SummaryCard key={card.title} {...card} />
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={18} className="text-gray-500" />

          <h2 className="font-semibold text-gray-900">Search & Filters</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search student, receipt or transaction ID..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Payments Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">Recent Transactions</h2>

            <p className="mt-1 text-xs text-gray-500">
              {totalRecords} total payment records
            </p>
          </div>

          <button
            onClick={fetchPayments}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
            <RefreshCw size={20} className="animate-spin" />
            Loading payments...
          </div>
        ) : payments.length === 0 ? (
          <div className="py-16 text-center">
            <CreditCard size={38} className="mx-auto text-gray-300" />

            <p className="mt-3 font-medium text-gray-700">
              No payment records found
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Collected payments will appear here.
            </p>

            <button
              onClick={() => setShowCollectModal(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus size={16} />
              Collect Payment
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Receipt</th>
                  <th className="px-5 py-4 font-medium">Student</th>
                  <th className="px-5 py-4 font-medium">Payment Date</th>
                  <th className="px-5 py-4 font-medium">Method</th>
                  <th className="px-5 py-4 font-medium">Transaction ID</th>
                  <th className="px-5 py-4 font-medium">Amount</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 text-right font-medium">Action</th>
                </tr>
              </thead>

              <tbody>
                {payments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="border-t border-gray-100 hover:bg-gray-50"
                  >
                    <td className="px-5 py-4 font-semibold text-gray-900">
                      {payment.receiptNumber || `#${payment.id}`}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">
                        {payment.student?.name || payment.studentName || "—"}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {payment.student?.admissionNumber || "—"}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                      {formatDate(payment.paidAt || payment.createdAt)}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {(payment.paymentMethod || "—").replaceAll("_", " ")}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {payment.transactionId || "—"}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                      {formatCurrency(payment.amount)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={payment.status} />
                    </td>

                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/institute/fee-payments/${payment.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:border-blue-300 hover:text-blue-600"
                      >
                        <Eye size={15} />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-5 py-4">
          <p className="text-xs text-gray-500">
            Showing {payments.length ? (page - 1) * PAGE_SIZE + 1 : 0} to{" "}
            {Math.min(page * PAGE_SIZE, totalRecords)} of {totalRecords} records
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              disabled={page <= 1 || loading}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft size={17} />
            </button>

            <span className="px-2 text-sm font-medium text-gray-700">
              {page} / {totalPages}
            </span>

            <button
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={page >= totalPages || loading}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

      <CollectPaymentModal
        open={showCollectModal}
        onClose={() => setShowCollectModal(false)}
        onCollected={fetchPayments}
      />
    </div>
  );
}
