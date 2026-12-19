
"use client";

import { useEffect, useState } from "react";
import { X, Loader2, CalendarPlus } from "lucide-react";

export default function ExtendSubscriptionModal({
  open,
  onClose,
  onSubmit,
  subscription,
  submitting = false,
}) {
  const [days, setDays] = useState("30");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setDays("30");
      setError("");
    }
  }, [open]);

  if (!open) return null;

  const currentEndDate = subscription?.endDate
    ? new Date(subscription.endDate)
    : null;

  const previewDate = currentEndDate
    ? new Date(
        Math.max(currentEndDate.getTime(), Date.now()) +
          Number(days || 0) * 24 * 60 * 60 * 1000
      )
    : null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const value = Number(days);

    if (!Number.isInteger(value) || value < 1 || value > 3650) {
      setError("Enter a valid number of days (1–3650).");
      return;
    }

    await onSubmit(value);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Extend Subscription
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Add extra days to the subscription.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Additional Days *
            </label>
            <input
              type="number"
              min="1"
              max="3650"
              step="1"
              value={days}
              onChange={(event) => setDays(event.target.value)}
              className="w-full text-black rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="rounded-xl bg-indigo-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-indigo-800">
              <CalendarPlus size={17} />
              Subscription expiry preview
            </div>

            <p className="mt-2 text-sm text-indigo-700">
              Current expiry:{" "}
              {currentEndDate
                ? currentEndDate.toLocaleDateString("en-IN")
                : "—"}
            </p>

            <p className="mt-1 text-sm font-semibold text-indigo-900">
              New expiry:{" "}
              {previewDate && !Number.isNaN(previewDate.getTime())
                ? previewDate.toLocaleDateString("en-IN")
                : "—"}
            </p>
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting && (
                <Loader2 size={16} className="animate-spin" />
              )}
              Extend Subscription
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
