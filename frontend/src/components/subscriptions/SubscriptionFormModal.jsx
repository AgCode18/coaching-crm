
"use client";

import { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";

export default function SubscriptionFormModal({
  open,
  onClose,
  onSubmit,
  institutes = [],
  plans = [],
  submitting = false,
}) {
  const [form, setForm] = useState({
    instituteId: "",
    planId: "",
  });

  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setForm({
        instituteId: "",
        planId: "",
      });
      setError("");
    }
  }, [open]);

  if (!open) return null;

  const activeInstitutes = institutes.filter(
    (institute) => institute.status === "ACTIVE"
  );

  const activePlans = plans.filter((plan) => plan.isActive);

  const selectedPlan = activePlans.find(
    (plan) => String(plan.id) === String(form.planId)
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.instituteId) {
      setError("Please select an institute.");
      return;
    }

    if (!form.planId) {
      setError("Please select a subscription plan.");
      return;
    }

    await onSubmit({
      instituteId: form.instituteId,
      planId: form.planId,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Create Subscription
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Assign a subscription plan to an institute.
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
              Select Institute *
            </label>

            <select
              value={form.instituteId}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  instituteId: event.target.value,
                }))
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">Choose institute</option>
              {activeInstitutes.map((institute) => (
                <option key={institute.id} value={institute.id}>
                  {institute.name} ({institute.instituteCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Select Plan *
            </label>

            <select
              value={form.planId}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  planId: event.target.value,
                }))
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">Choose subscription plan</option>
              {activePlans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name}
                </option>
              ))}
            </select>
          </div>

          {selectedPlan && (
            <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
              <h3 className="font-semibold text-gray-900">
                Selected Plan Details
              </h3>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-gray-500">Plan Price</p>
                  <p className="mt-1 font-semibold text-gray-900">
                    ₹{Number(selectedPlan.price).toLocaleString("en-IN")}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Duration</p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {selectedPlan.durationDays} days
                  </p>
                </div>

                <div className="col-span-2">
                  <p className="text-xs text-gray-500">Maximum Students</p>
                  <p className="mt-1 font-semibold text-gray-900">
                    {Number(selectedPlan.maxStudents).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeInstitutes.length === 0 && (
            <p className="text-sm text-orange-600">
              No active institutes are available.
            </p>
          )}

          {activePlans.length === 0 && (
            <p className="text-sm text-orange-600">
              No active subscription plans are available.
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
              disabled={
                submitting ||
                activeInstitutes.length === 0 ||
                activePlans.length === 0
              }
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting && (
                <Loader2 size={16} className="animate-spin" />
              )}
              Create Subscription
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
