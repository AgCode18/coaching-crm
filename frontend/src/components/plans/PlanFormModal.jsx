
"use client";

import { useEffect, useState } from "react";
import { X, Loader2, CheckCircle2 } from "lucide-react";

const initialForm = {
  name: "",
  slug: "",
  description: "",
  price: "",
  durationDays: "30",
  maxStudents: "100",
  isActive: true,
};

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-900 caret-indigo-600 outline-none transition placeholder:font-normal placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500";

const labelClass =
  "mb-1.5 block text-sm font-semibold text-gray-700";

export default function PlanFormModal({
  open,
  onClose,
  onSubmit,
  plan = null,
  submitting = false,
}) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    if (plan) {
      setForm({
        name: plan.name || "",
        slug: plan.slug || "",
        description: plan.description || "",
        price: String(plan.price ?? ""),
        durationDays: String(plan.durationDays ?? 30),
        maxStudents: String(plan.maxStudents ?? 100),
        isActive: Boolean(plan.isActive),
      });
    } else {
      setForm(initialForm);
    }

    setError("");
  }, [open, plan]);

  if (!open) return null;

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Plan name is required.");
      return;
    }

    if (!form.slug.trim()) {
      setError("Plan slug is required.");
      return;
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(form.slug.trim())) {
      setError("Use only letters, numbers and single hyphens in the slug.");
      return;
    }

    if (
      form.price === "" ||
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) < 0
    ) {
      setError("Enter a valid plan price.");
      return;
    }

    if (
      !Number.isInteger(Number(form.durationDays)) ||
      Number(form.durationDays) < 1
    ) {
      setError("Duration must be at least 1 day.");
      return;
    }

    if (
      !Number.isInteger(Number(form.maxStudents)) ||
      Number(form.maxStudents) < 1
    ) {
      setError("Maximum students must be at least 1.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      description: form.description.trim() || null,
      price: Number(form.price),
      durationDays: Number(form.durationDays),
      maxStudents: Number(form.maxStudents),
      isActive: form.isActive,
    };

    await onSubmit(payload);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-white px-6 py-5">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <CheckCircle2 size={19} />
              </div>

              <h2 className="text-lg font-bold text-gray-900">
                {plan ? "Edit Subscription Plan" : "Create Subscription Plan"}
              </h2>
            </div>

            <p className="mt-1.5 text-sm text-gray-500">
              Configure pricing and plan limits.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-5 overflow-y-auto p-6">

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

              {/* Plan Name */}
              <div className="sm:col-span-2">
                <label htmlFor="plan-name" className={labelClass}>
                  Plan Name <span className="text-red-500">*</span>
                </label>

                <input
                  id="plan-name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Premium Plan"
                  disabled={submitting}
                  className={inputClass}
                />
              </div>

              {/* Slug */}
              <div className="sm:col-span-2">
                <label htmlFor="plan-slug" className={labelClass}>
                  Plan Slug <span className="text-red-500">*</span>
                </label>

                <input
                  id="plan-slug"
                  name="slug"
                  value={form.slug}
                  onChange={handleChange}
                  placeholder="premium-plan"
                  disabled={submitting}
                  className={inputClass}
                />

                <p className="mt-1.5 text-xs text-gray-500">
                  Use lowercase letters, numbers and hyphens.
                </p>
              </div>

              {/* Price */}
              <div>
                <label htmlFor="plan-price" className={labelClass}>
                  Price (₹) <span className="text-red-500">*</span>
                </label>

                <input
                  id="plan-price"
                  type="number"
                  min="0"
                  step="0.01"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="999"
                  disabled={submitting}
                  className={inputClass}
                />
              </div>

              {/* Duration */}
              <div>
                <label htmlFor="plan-duration" className={labelClass}>
                  Duration (Days) <span className="text-red-500">*</span>
                </label>

                <input
                  id="plan-duration"
                  type="number"
                  min="1"
                  step="1"
                  name="durationDays"
                  value={form.durationDays}
                  onChange={handleChange}
                  disabled={submitting}
                  className={inputClass}
                />
              </div>

              {/* Max Students */}
              <div className="sm:col-span-2">
                <label htmlFor="plan-students" className={labelClass}>
                  Maximum Students <span className="text-red-500">*</span>
                </label>

                <input
                  id="plan-students"
                  type="number"
                  min="1"
                  step="1"
                  name="maxStudents"
                  value={form.maxStudents}
                  onChange={handleChange}
                  disabled={submitting}
                  className={inputClass}
                />
              </div>

              {/* Description */}
              <div className="sm:col-span-2">
                <label htmlFor="plan-description" className={labelClass}>
                  Description
                </label>

                <textarea
                  id="plan-description"
                  name="description"
                  rows={3}
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe what's included in this plan..."
                  disabled={submitting}
                  className={`${inputClass} resize-y`}
                />
              </div>

              {/* Active Toggle */}
              <div className="sm:col-span-2">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 transition hover:border-indigo-200 hover:bg-indigo-50/40">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">
                      Active Plan
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Make this plan available for subscriptions.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    name="isActive"
                    checked={form.isActive}
                    onChange={handleChange}
                    disabled={submitting}
                    className="h-4 w-4 cursor-pointer rounded border-gray-300 text-indigo-600 accent-indigo-600 focus:ring-indigo-500"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 justify-end gap-3 border-t border-gray-100 bg-gray-50/70 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && (
                <Loader2 size={16} className="animate-spin" />
              )}

              {plan ? "Save Changes" : "Create Plan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
