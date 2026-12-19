
"use client";

import { useEffect, useState } from "react";
import { X, Loader2, CreditCard } from "lucide-react";

export default function CreatePaymentOrderModal({
  open,
  onClose,
  onSubmit,
  subscriptions = [],
  submitting = false,
}) {
  const [subscriptionId, setSubscriptionId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setSubscriptionId("");
      setError("");
    }
  }, [open]);

  if (!open) return null;

  const selectedSubscription = subscriptions.find(
    (item) => String(item.id) === String(subscriptionId)
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!subscriptionId) {
      setError("Please select a subscription.");
      return;
    }

    await onSubmit({ subscriptionId });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Create Razorpay Order
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Select a subscription for payment collection.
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
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Select Subscription *
            </label>

            <select
              value={subscriptionId}
              onChange={(event) => setSubscriptionId(event.target.value)}
              className="w-full text-black rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">Choose subscription</option>
              {subscriptions.map((subscription) => (
                <option key={subscription.id} value={subscription.id}>
                  {subscription.institute?.name || "Institute"} —{" "}
                  {subscription.plan?.name || "Plan"} — ₹
                  {Number(subscription.amount || 0).toLocaleString("en-IN")}
                </option>
              ))}
            </select>
          </div>

          {selectedSubscription && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
              <div className="flex items-center gap-2 font-semibold text-indigo-900">
                <CreditCard size={17} />
                Payment Summary
              </div>

              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-gray-600">Institute</span>
                  <span className="text-right font-medium text-gray-900">
                    {selectedSubscription.institute?.name || "—"}
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-gray-600">Plan</span>
                  <span className="font-medium text-gray-900">
                    {selectedSubscription.plan?.name || "—"}
                  </span>
                </div>

                <div className="flex justify-between gap-3 border-t border-indigo-100 pt-2">
                  <span className="font-semibold text-gray-700">
                    Amount
                  </span>
                  <span className="font-bold text-indigo-900">
                    ₹{Number(selectedSubscription.amount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          )}

          {subscriptions.length === 0 && (
            <p className="text-sm text-orange-600">
              No subscriptions are available for payment order creation.
            </p>
          )}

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
              disabled={submitting || !subscriptions.length}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting && (
                <Loader2 size={16} className="animate-spin" />
              )}
              Create Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
