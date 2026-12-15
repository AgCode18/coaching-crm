"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Wallet,
  IndianRupee,
  CalendarDays,
  Tag,
  Building2,
  CreditCard,
  FileText,
  Hash,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Receipt,
  StickyNote,
} from "lucide-react";

import instituteExpenseService from "@/services/instituteExpenseService";

const paymentMethods = ["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"];

const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const unwrap = (response) => response?.data ?? response ?? {};

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

export default function InstituteExpenseDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const expenseId = params?.id;

  const [expense, setExpense] = useState(null);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showEditModal, setShowEditModal] = useState(false);

  const [form, setForm] = useState({
    categoryId: "",
    title: "",
    description: "",
    amount: "",
    paymentMethod: "CASH",
    expenseDate: "",
    referenceNumber: "",
    vendorName: "",
    notes: "",
  });

  const fetchExpense = useCallback(async () => {
    if (!expenseId) return;

    setLoading(true);
    setError("");

    try {
      const response = unwrap(
        await instituteExpenseService.getExpenseById(expenseId),
      );

      const record = response.expense || response.record || response;

      if (!record?.id) {
        throw new Error("Expense record not found.");
      }

      setExpense(record);

      setForm({
        categoryId: String(record.categoryId || ""),
        title: record.title || "",
        description: record.description || "",
        amount: String(record.amount ?? ""),
        paymentMethod: record.paymentMethod || "CASH",
        expenseDate: record.expenseDate
          ? new Date(record.expenseDate).toISOString().slice(0, 10)
          : "",
        referenceNumber: record.referenceNumber || "",
        vendorName: record.vendorName || "",
        notes: record.notes || "",
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [expenseId]);

  const fetchCategories = useCallback(async () => {
    try {
      const response = unwrap(
        await instituteExpenseService.getCategories({
          page: 1,
          limit: 500,
        }),
      );

      setCategories(
        response.categories ||
          response.items ||
          (Array.isArray(response) ? response : []),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    fetchExpense();
    fetchCategories();
  }, [fetchExpense, fetchCategories]);

  const openEditModal = () => {
    if (!expense) return;

    setForm({
      categoryId: String(expense.categoryId || ""),
      title: expense.title || "",
      description: expense.description || "",
      amount: String(expense.amount ?? ""),
      paymentMethod: expense.paymentMethod || "CASH",
      expenseDate: expense.expenseDate
        ? new Date(expense.expenseDate).toISOString().slice(0, 10)
        : "",
      referenceNumber: expense.referenceNumber || "",
      vendorName: expense.vendorName || "",
      notes: expense.notes || "",
    });

    setError("");
    setShowEditModal(true);
  };

  const handleUpdate = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      ...form,
      categoryId: Number(form.categoryId),
      amount: Number(form.amount),
      referenceNumber: form.referenceNumber.trim() || null,
      vendorName: form.vendorName.trim() || null,
      description: form.description.trim() || null,
      notes: form.notes.trim() || null,
    };

    try {
      await instituteExpenseService.updateExpense(expenseId, payload);

      setShowEditModal(false);
      setSuccess("Expense updated successfully.");

      await fetchExpense();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${expense?.title}"?`,
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");

    try {
      await instituteExpenseService.deleteExpense(expenseId);

      router.push("/institute/expenses");
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            className="mx-auto mb-3 animate-spin text-blue-600"
            size={30}
          />
          <p className="text-sm text-gray-500">Loading expense details...</p>
        </div>
      </div>
    );
  }

  if (!expense) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
        <AlertCircle size={36} className="mx-auto mb-3 text-red-400" />
        <h2 className="font-semibold text-gray-900">Expense not found</h2>
        <p className="mt-1 text-sm text-gray-500">
          {error || "The requested expense record could not be found."}
        </p>

        <Link
          href="/institute/expenses"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <ArrowLeft size={16} />
          Back to Expenses
        </Link>
      </div>
    );
  }

  const DetailItem = ({ icon: Icon, label, value }) => (
    <div className="flex gap-3 rounded-lg border border-gray-100 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-50 text-gray-600">
        <Icon size={19} />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-gray-900">
          {value || "—"}
        </p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/institute/expenses"
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
          >
            <ArrowLeft size={16} />
            Back to Expenses
          </Link>

          <h1 className="text-2xl font-bold text-gray-900">Expense Details</h1>

          <p className="mt-1 text-sm text-gray-500">
            View and manage this institute expense record.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={openEditModal}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <Pencil size={17} />
            Edit
          </button>

          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? (
              <RefreshCw size={17} className="animate-spin" />
            ) : (
              <Trash2 size={17} />
            )}
            Delete
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      {/* Amount Card */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-700 p-6 text-white shadow-sm">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-blue-100">Total Expense Amount</p>
            <h2 className="mt-2 text-3xl font-bold">
              {formatCurrency(expense.amount)}
            </h2>
            <p className="mt-2 text-sm text-blue-100">{expense.title}</p>
          </div>

          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15">
            <IndianRupee size={32} />
          </div>
        </div>
      </div>

      {/* Main Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 font-semibold text-gray-900">
              Expense Information
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailItem
                icon={Receipt}
                label="Expense Title"
                value={expense.title}
              />

              <DetailItem
                icon={Tag}
                label="Category"
                value={expense.category?.name || expense.categoryName}
              />

              <DetailItem
                icon={CalendarDays}
                label="Expense Date"
                value={formatDate(expense.expenseDate)}
              />

              <DetailItem
                icon={IndianRupee}
                label="Amount"
                value={formatCurrency(expense.amount)}
              />

              <DetailItem
                icon={CreditCard}
                label="Payment Method"
                value={(expense.paymentMethod || "—").replaceAll("_", " ")}
              />

              <DetailItem
                icon={Building2}
                label="Vendor Name"
                value={expense.vendorName}
              />

              <DetailItem
                icon={Hash}
                label="Reference Number"
                value={expense.referenceNumber}
              />

              <DetailItem
                icon={CalendarDays}
                label="Created On"
                value={formatDate(expense.createdAt)}
              />
            </div>
          </div>

          {/* Description */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <FileText size={19} className="text-gray-500" />
              <h2 className="font-semibold text-gray-900">Description</h2>
            </div>

            <p className="whitespace-pre-wrap text-sm leading-6 text-gray-600">
              {expense.description || "No description provided."}
            </p>
          </div>

          {/* Notes */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <StickyNote size={19} className="text-gray-500" />
              <h2 className="font-semibold text-gray-900">Additional Notes</h2>
            </div>

            <p className="whitespace-pre-wrap text-sm leading-6 text-gray-600">
              {expense.notes || "No additional notes."}
            </p>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 font-semibold text-gray-900">
              Payment Information
            </h2>

            <div className="space-y-4">
              <div>
                <p className="text-xs text-gray-500">Payment Method</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {(expense.paymentMethod || "—").replaceAll("_", " ")}
                </p>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <p className="text-xs text-gray-500">Reference Number</p>
                <p className="mt-1 break-all text-sm font-semibold text-gray-900">
                  {expense.referenceNumber || "Not provided"}
                </p>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <p className="text-xs text-gray-500">Vendor</p>
                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {expense.vendorName || "Not provided"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 font-semibold text-gray-900">
              Record Information
            </h2>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Expense ID</span>
                <span className="font-medium text-gray-900">#{expense.id}</span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Created</span>
                <span className="font-medium text-gray-900">
                  {formatDate(expense.createdAt)}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Last Updated</span>
                <span className="font-medium text-gray-900">
                  {formatDate(expense.updatedAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
            <div className="flex gap-3">
              <Wallet size={20} className="shrink-0 text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-blue-900">
                  Expense Record
                </p>
                <p className="mt-1 text-xs leading-5 text-blue-700">
                  This record belongs to your institute and is included in your
                  expense reports and financial summaries.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Edit Expense
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Update expense information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Expense Title *
                  </label>
                  <input
                    required
                    maxLength={150}
                    value={form.title}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        title: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Category *
                  </label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        categoryId: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Amount (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        amount: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Expense Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={form.expenseDate}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        expenseDate: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Payment Method *
                  </label>
                  <select
                    required
                    value={form.paymentMethod}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        paymentMethod: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  >
                    {paymentMethods.map((method) => (
                      <option key={method} value={method}>
                        {method.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Vendor Name
                  </label>
                  <input
                    value={form.vendorName}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        vendorName: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Reference Number
                  </label>
                  <input
                    value={form.referenceNumber}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        referenceNumber: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        description: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Notes
                  </label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        notes: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Updating..." : "Update Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
