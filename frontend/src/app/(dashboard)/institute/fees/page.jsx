"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  RefreshCw,
  IndianRupee,
  Wallet,
  Clock,
  AlertCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  Receipt,
  Users,
  CalendarDays,
  Filter,
} from "lucide-react";

import instituteFeeService from "@/services/instituteFeeService";
import instituteStudentService from "@/services/instituteStudentService";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "PARTIAL", label: "Partially Paid" },
  { value: "PAID", label: "Paid" },
  { value: "OVERDUE", label: "Overdue" },
];

const STATUS_STYLES = {
  PENDING: "bg-yellow-50 text-yellow-700",
  PARTIAL: "bg-blue-50 text-blue-700",
  PAID: "bg-green-50 text-green-700",
  OVERDUE: "bg-red-50 text-red-700",
};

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

function CreateFeeModal({ open, onClose, onCreated }) {
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    studentId: "",
    feeTitle: "",
    totalAmount: "",
    discount: "0",
    dueDate: "",
    description: "",
  });

  const loadStudents = useCallback(async () => {
    try {
      setLoadingStudents(true);

      const response = await instituteStudentService.getStudents({
        page: 1,
        limit: 500,
        status: "ACTIVE",
      });

      const data = extractData(response);

      setStudents(
        Array.isArray(data) ? data : data?.students || data?.items || [],
      );
    } catch {
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      loadStudents();
    }
  }, [open, loadStudents]);

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const totalAmount = Number(form.totalAmount) || 0;
  const discount = Number(form.discount) || 0;
  const finalAmount = Math.max(0, totalAmount - discount);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.studentId) {
      setError("Please select a student.");
      return;
    }

    if (!form.feeTitle.trim()) {
      setError("Please enter a fee title.");
      return;
    }

    if (totalAmount <= 0) {
      setError("Fee amount must be greater than zero.");
      return;
    }

    if (discount < 0 || discount > totalAmount) {
      setError("Discount cannot exceed the total amount.");
      return;
    }

    try {
      setSaving(true);

      await instituteFeeService.createFee({
        studentId: Number(form.studentId),
        feeTitle: form.feeTitle.trim(),
        totalAmount,
        discount,
        dueDate: form.dueDate || null,
        description: form.description.trim() || undefined,
      });

      setForm({
        studentId: "",
        feeTitle: "",
        totalAmount: "",
        discount: "0",
        dueDate: "",
        description: "",
      });

      onCreated();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create fee.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Create Student Fee
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Assign a new fee to a student.
            </p>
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
            <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Select Student *
            </label>

            <select
              required
              value={form.studentId}
              onChange={(e) => updateField("studentId", e.target.value)}
              disabled={loadingStudents}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="">
                {loadingStudents ? "Loading students..." : "Select student"}
              </option>

              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name} ({student.admissionNumber || student.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Fee Title *
            </label>

            <input
              required
              value={form.feeTitle}
              onChange={(e) => updateField("feeTitle", e.target.value)}
              placeholder="e.g. January 2027 Tuition Fee"
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Total Amount (₹) *
              </label>

              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={form.totalAmount}
                onChange={(e) => updateField("totalAmount", e.target.value)}
                placeholder="Enter amount"
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Discount (₹)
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

          <div className="rounded-lg bg-blue-50 p-4">
            <p className="text-sm text-blue-700">Final Fee Amount</p>
            <p className="mt-1 text-xl font-bold text-blue-900">
              {formatCurrency(finalAmount)}
            </p>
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
              placeholder="Optional fee details..."
              className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || loadingStudents || students.length === 0}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving && <RefreshCw size={15} className="animate-spin" />}
              Create Fee
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function InstituteFeesPage() {
  const [fees, setFees] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
  });

  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchFees = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [feesResponse, summaryResponse] = await Promise.all([
        instituteFeeService.getFees({
          page,
          limit: PAGE_SIZE,
          search: search.trim() || undefined,
          status: status || undefined,
        }),
        instituteFeeService.getFeeSummary(),
      ]);

      const feeData = extractData(feesResponse);
      const summaryData = extractData(summaryResponse);

      setFees(
        Array.isArray(feeData)
          ? feeData
          : feeData?.fees || feeData?.items || [],
      );

      setPagination(
        feesResponse?.pagination || feeData?.pagination || {
          page,
          total: Array.isArray(feeData) ? feeData.length : 0,
          totalPages: 1,
        },
      );

      setSummary(summaryData?.summary || summaryData || {});
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load fee records.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    fetchFees();
  }, [fetchFees]);

  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);

  const totalRecords = Number(pagination.total) || 0;

  const summaryCards = [
    {
      title: "Total Fees",
      value: formatCurrency(summary.totalAmount ?? summary.totalFees ?? 0),
      subtitle: `${summary.totalRecords ?? summary.totalFeesCount ?? 0} fee records`,
      icon: Receipt,
      color: "blue",
    },
    {
      title: "Collected Amount",
      value: formatCurrency(
        summary.collectedAmount ?? summary.totalCollected ?? summary.paidAmount ?? 0,
      ),
      subtitle: "Total amount received",
      icon: Wallet,
      color: "green",
    },
    {
      title: "Pending Amount",
      value: formatCurrency(summary.pendingAmount ?? summary.totalPending ?? 0),
      subtitle: "Amount yet to be collected",
      icon: Clock,
      color: "yellow",
    },
    {
      title: "Overdue Fees",
      value: formatCurrency(summary.overdueAmount ?? summary.totalOverdue ?? 0),
      subtitle: `${summary.overdueCount ?? summary.overdueRecords ?? 0} overdue records`,
      icon: AlertCircle,
      color: "red",
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fee Management</h1>

          <p className="mt-1 text-sm text-gray-500">
            Create student fees and manage outstanding payments.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Create Fee
        </button>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}

          <button onClick={fetchFees} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {/* Summary Cards */}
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
              placeholder="Search by student name or fee title..."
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

      {/* Fee Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">Student Fee Records</h2>

            <p className="mt-1 text-xs text-gray-500">
              {totalRecords} total records
            </p>
          </div>

          <button
            onClick={fetchFees}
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
            Loading fees...
          </div>
        ) : fees.length === 0 ? (
          <div className="py-16 text-center">
            <Receipt size={38} className="mx-auto text-gray-300" />

            <p className="mt-3 font-medium text-gray-700">
              No fee records found
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Create a fee for a student to get started.
            </p>

            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus size={16} />
              Create Fee
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Student</th>
                  <th className="px-5 py-4 font-medium">Fee Title</th>
                  <th className="px-5 py-4 font-medium">Total</th>
                  <th className="px-5 py-4 font-medium">Paid</th>
                  <th className="px-5 py-4 font-medium">Pending</th>
                  <th className="px-5 py-4 font-medium">Due Date</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 text-right font-medium">Action</th>
                </tr>
              </thead>

              <tbody>
                {fees.map((fee) => {
                  const student = fee.student || {};

                  return (
                    <tr
                      key={fee.id}
                      className="border-t border-gray-100 hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900">
                          {student.name || fee.studentName || "—"}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {student.admissionNumber ||
                            fee.admissionNumber ||
                            "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-800">
                          {fee.feeTitle || "—"}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {student.course?.name || "Student Fee"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium text-gray-900">
                        {formatCurrency(fee.finalAmount ?? fee.totalAmount)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-green-700">
                        {formatCurrency(fee.paidAmount)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium text-red-600">
                        {formatCurrency(fee.pendingAmount)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                        {formatDate(fee.dueDate)}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={fee.status} />
                      </td>

                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/institute/fees/${fee.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:border-blue-300 hover:text-blue-600"
                        >
                          <Eye size={15} />
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-5 py-4">
          <p className="text-xs text-gray-500">
            Showing {fees.length ? (page - 1) * PAGE_SIZE + 1 : 0} to{" "}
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

      <CreateFeeModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={fetchFees}
      />
    </div>
  );
}
