"use client";

import { useEffect, useState } from "react";
import { X, Loader2, Building2, CreditCard, CheckCircle2 } from "lucide-react";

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
      setForm({ instituteId: "", planId: "" });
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

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-900 caret-indigo-600 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500";

  const labelClass = "mb-2 block text-sm font-semibold text-gray-700";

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gray-100 bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-5">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-gray-900">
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
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* Error */}
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              <X size={17} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* Institute */}
          <div>
            <label className={labelClass}>
              Select Institute <span className="text-red-500">*</span>
            </label>

            <div className="relative">
              <Building2
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <select
                value={form.instituteId}
                disabled={submitting}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    instituteId: event.target.value,
                  }))
                }
                className={`${inputClass} pl-10`}
              >
                <option value="">Choose institute</option>
                {activeInstitutes.map((institute) => (
                  <option key={institute.id} value={institute.id}>
                    {institute.name} ({institute.instituteCode})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Plan */}
          <div>
            <label className={labelClass}>
              Select Plan <span className="text-red-500">*</span>
            </label>

            <div className="relative">
              <CreditCard
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <select
                value={form.planId}
                disabled={submitting}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    planId: event.target.value,
                  }))
                }
                className={`${inputClass} pl-10`}
              >
                <option value="">Choose subscription plan</option>
                {activePlans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected Plan Details */}
          {selectedPlan && (
            <div className="overflow-hidden rounded-xl border border-indigo-100 bg-indigo-50/70">
              <div className="flex items-center gap-2 border-b border-indigo-100 px-4 py-3">
                <CheckCircle2 size={18} className="text-indigo-600" />
                <h3 className="text-sm font-bold text-gray-900">
                  Selected Plan Details
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-4 p-4">
                <div className="rounded-lg border border-indigo-100 bg-white p-3">
                  <p className="text-xs font-medium text-gray-500">
                    Plan Price
                  </p>
                  <p className="mt-1.5 text-lg font-bold text-gray-900">
                    ₹{Number(selectedPlan.price).toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="rounded-lg border border-indigo-100 bg-white p-3">
                  <p className="text-xs font-medium text-gray-500">
                    Duration
                  </p>
                  <p className="mt-1.5 text-lg font-bold text-gray-900">
                    {selectedPlan.durationDays} days
                  </p>
                </div>

                <div className="col-span-2 rounded-lg border border-indigo-100 bg-white p-3">
                  <p className="text-xs font-medium text-gray-500">
                    Maximum Students
                  </p>
                  <p className="mt-1.5 text-lg font-bold text-gray-900">
                    {Number(selectedPlan.maxStudents).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Empty States */}
          {activeInstitutes.length === 0 && (
            <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-700">
              No active institutes are available.
            </div>
          )}

          {activePlans.length === 0 && (
            <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-700">
              No active subscription plans are available.
            </div>
          )}

          {/* Footer */}
          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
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
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Subscription"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}