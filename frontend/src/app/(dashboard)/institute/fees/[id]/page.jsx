"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Receipt,
  User,
  BookOpen,
  CalendarDays,
  IndianRupee,
  Wallet,
  Clock,
  CheckCircle2,
  Pencil,
  X,
  RefreshCw,
  AlertCircle,
  CreditCard,
  FileText,
} from "lucide-react";

import instituteFeeService from "@/services/instituteFeeService";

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
    month: "short",
    year: "numeric",
  });
}

const STATUS_STYLES = {
  PENDING: "bg-yellow-50 text-yellow-700",
  PARTIAL: "bg-blue-50 text-blue-700",
  PAID: "bg-green-50 text-green-700",
  OVERDUE: "bg-red-50 text-red-700",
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

      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-1 text-sm font-semibold text-gray-900">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function EditFeeModal({ fee, open, onClose, onUpdated }) {
  const [form, setForm] = useState({
    feeTitle: "",
    totalAmount: "",
    discount: "",
    dueDate: "",
    description: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (fee && open) {
      setForm({
        feeTitle: fee.feeTitle || "",
        totalAmount: fee.totalAmount ?? "",
        discount: fee.discount ?? 0,
        dueDate: fee.dueDate
          ? new Date(fee.dueDate).toISOString().slice(0, 10)
          : "",
        description: fee.description || "",
      });

      setError("");
    }
  }, [fee, open]);

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const totalAmount = Number(form.totalAmount);
    const discount = Number(form.discount);

    if (!form.feeTitle.trim()) {
      setError("Fee title is required.");
      return;
    }

    if (totalAmount <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }

    if (discount < 0 || discount > totalAmount) {
      setError("Invalid discount amount.");
      return;
    }

    try {
      setSaving(true);

      await instituteFeeService.updateFee(fee.id, {
        feeTitle: form.feeTitle.trim(),
        totalAmount,
        discount,
        dueDate: form.dueDate || null,
        description: form.description.trim(),
      });

      onUpdated();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update fee.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Edit Fee</h2>
            <p className="mt-1 text-xs text-gray-500">Update fee details.</p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Fee Title *
            </label>

            <input
              required
              value={form.feeTitle}
              onChange={(e) => updateField("feeTitle", e.target.value)}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Total Amount *
              </label>

              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={form.totalAmount}
                onChange={(e) => updateField("totalAmount", e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Discount
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={form.discount}
                onChange={(e) => updateField("discount", e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Due Date
            </label>

            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => updateField("dueDate", e.target.value)}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Description
            </label>

            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving && <RefreshCw size={15} className="animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function InstituteFeeDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const feeId = params?.id;

  const [fee, setFee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showEditModal, setShowEditModal] = useState(false);

  const fetchFee = useCallback(async () => {
    if (!feeId) return;

    try {
      setLoading(true);
      setError("");

      const response = await instituteFeeService.getFeeById(feeId);
      const data = extractData(response);

      setFee(data?.fee || data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load fee details.");
    } finally {
      setLoading(false);
    }
  }, [feeId]);

  useEffect(() => {
    fetchFee();
  }, [fetchFee]);

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center gap-3 text-gray-500">
        <RefreshCw size={20} className="animate-spin" />
        Loading fee details...
      </div>
    );
  }

  if (error || !fee) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
        <AlertCircle size={38} className="mx-auto text-red-500" />

        <p className="mt-3 font-semibold text-gray-900">Unable to load fee</p>

        <p className="mt-1 text-sm text-gray-500">
          {error || "Fee record not found."}
        </p>

        <div className="mt-5 flex justify-center gap-3">
          <button
            onClick={() => router.back()}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm"
          >
            Go Back
          </button>

          <button
            onClick={fetchFee}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const student = fee.student || {};
  const payments = fee.payments || fee.paymentHistory || [];

  const totalAmount = Number(fee.totalAmount) || 0;
  const discount = Number(fee.discount) || 0;
  const finalAmount =
    Number(fee.finalAmount) || Math.max(0, totalAmount - discount);
  const paidAmount = Number(fee.paidAmount) || 0;
  const pendingAmount =
    Number(fee.pendingAmount) || Math.max(0, finalAmount - paidAmount);

  const canEdit = paidAmount <= 0;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/institute/fees"
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
          >
            <ArrowLeft size={16} />
            Back to Fees
          </Link>

          <h1 className="text-2xl font-bold text-gray-900">Fee Details</h1>

          <p className="mt-1 text-sm text-gray-500">Fee record #{fee.id}</p>
        </div>

        {canEdit && (
          <button
            onClick={() => setShowEditModal(true)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Pencil size={16} />
            Edit Fee
          </button>
        )}
      </div>

      {/* Main Amount Card */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-700 p-6 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-blue-100">Final Fee Amount</p>

            <h2 className="mt-2 text-3xl font-bold">
              {formatCurrency(finalAmount)}
            </h2>

            <div className="mt-4">
              <StatusBadge status={fee.status} />
            </div>
          </div>

          <div className="rounded-xl bg-white/15 p-3">
            <Receipt size={30} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/20 pt-5 sm:grid-cols-3">
          <div>
            <p className="text-xs text-blue-100">Total Fee</p>
            <p className="mt-1 text-lg font-semibold">
              {formatCurrency(totalAmount)}
            </p>
          </div>

          <div>
            <p className="text-xs text-blue-100">Paid Amount</p>
            <p className="mt-1 text-lg font-semibold">
              {formatCurrency(paidAmount)}
            </p>
          </div>

          <div>
            <p className="text-xs text-blue-100">Pending Amount</p>
            <p className="mt-1 text-lg font-semibold">
              {formatCurrency(pendingAmount)}
            </p>
          </div>
        </div>
      </div>

      {/* Information Cards */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-5 flex items-center gap-2">
            <User size={19} className="text-blue-600" />
            <h2 className="font-semibold text-gray-900">Student Information</h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <InfoItem label="Student Name" value={student.name} icon={User} />

            <InfoItem
              label="Admission Number"
              value={student.admissionNumber}
              icon={Receipt}
            />

            <InfoItem label="Phone" value={student.phone} />

            <InfoItem label="Email" value={student.email} />

            <InfoItem
              label="Course"
              value={student.course?.name}
              icon={BookOpen}
            />

            <InfoItem label="Batch" value={student.batch?.name} />
          </div>

          <Link
            href={`/institute/students/${student.id || fee.studentId}`}
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            View Student Profile
            <ArrowLeft size={14} className="rotate-180" />
          </Link>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-5 flex items-center gap-2">
            <FileText size={19} className="text-blue-600" />
            <h2 className="font-semibold text-gray-900">Fee Information</h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <InfoItem label="Fee Title" value={fee.feeTitle} icon={Receipt} />

            <InfoItem
              label="Due Date"
              value={formatDate(fee.dueDate)}
              icon={CalendarDays}
            />

            <InfoItem
              label="Created On"
              value={formatDate(fee.createdAt)}
              icon={CalendarDays}
            />

            <InfoItem
              label="Last Updated"
              value={formatDate(fee.updatedAt)}
              icon={Clock}
            />

            <InfoItem
              label="Discount"
              value={formatCurrency(discount)}
              icon={IndianRupee}
            />

            <InfoItem label="Fee Status" value={fee.status} />
          </div>

          {fee.description && (
            <div className="mt-5 border-t border-gray-100 pt-4">
              <p className="text-xs text-gray-500">Description</p>
              <p className="mt-2 text-sm text-gray-700">{fee.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Payment History */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">Payment History</h2>

            <p className="mt-1 text-xs text-gray-500">
              {payments.length} payment records
            </p>
          </div>

          <CreditCard size={20} className="text-gray-400" />
        </div>

        {payments.length === 0 ? (
          <div className="py-12 text-center">
            <Wallet size={34} className="mx-auto text-gray-300" />

            <p className="mt-3 font-medium text-gray-700">
              No payments received yet
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Payment records will appear here after collection.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Receipt No.</th>
                  <th className="px-5 py-4 font-medium">Date</th>
                  <th className="px-5 py-4 font-medium">Method</th>
                  <th className="px-5 py-4 font-medium">Transaction ID</th>
                  <th className="px-5 py-4 font-medium">Amount</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                </tr>
              </thead>

              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-t border-gray-100">
                    <td className="px-5 py-4 font-semibold text-gray-900">
                      {payment.receiptNumber || `#${payment.id}`}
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Fee Progress */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">Payment Progress</h2>

            <p className="mt-1 text-xs text-gray-500">
              Amount collected against total fee.
            </p>
          </div>

          <CheckCircle2 size={22} className="text-green-600" />
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-green-500 transition-all"
            style={{
              width: `${
                finalAmount > 0
                  ? Math.min(100, (paidAmount / finalAmount) * 100)
                  : 0
              }%`,
            }}
          />
        </div>

        <div className="mt-3 flex justify-between text-sm">
          <span className="font-medium text-green-700">
            {finalAmount > 0
              ? `${Math.min(100, (paidAmount / finalAmount) * 100).toFixed(1)}% Collected`
              : "0% Collected"}
          </span>

          <span className="text-gray-500">
            {formatCurrency(pendingAmount)} remaining
          </span>
        </div>
      </div>

      <EditFeeModal
        fee={fee}
        open={showEditModal}
        onClose={() => setShowEditModal(false)}
        onUpdated={fetchFee}
      />
    </div>
  );
}
