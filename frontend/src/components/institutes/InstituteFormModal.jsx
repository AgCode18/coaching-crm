"use client";

import { useState } from "react";
import { X, Building2, Loader2 } from "lucide-react";

const inputClass =
  "mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10";

export default function InstituteFormModal({ open, ...props }) {
  if (!open) return null;

  return <InstituteForm key={props.institute?.id ?? "create"} {...props} />;
}

function InstituteForm({
  onClose,
  onSubmit,
  institute = null,
  submitting = false,
}) {
  const isEdit = Boolean(institute);
  const [form, setForm] = useState({
    name: institute?.name || "",
    email: institute?.email || "",
    phone: institute?.phone || "",
    address: institute?.address || "",
    city: institute?.city || "",
    state: institute?.state || "",
    instituteType: institute?.instituteType || "COACHING",
    ownerName: "",
    ownerEmail: "",
  });
  const [errors, setErrors] = useState({});

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.name.trim()) {
      nextErrors.name = "Institute name is required.";
    }

    if (!isEdit && !form.ownerName.trim()) {
      nextErrors.ownerName = "Owner name is required.";
    }

    if (!isEdit && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.ownerEmail.trim())) {
      nextErrors.ownerEmail = "Enter a valid owner email.";
    }

    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = "Enter a valid institute email.";
    }

    if (form.phone && !/^[0-9+\-\s()]{7,20}$/.test(form.phone.trim())) {
      nextErrors.phone = "Enter a valid phone number.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      address: form.address.trim() || null,
      city: form.city.trim() || null,
      state: form.state.trim() || null,
      instituteType: form.instituteType,
    };

    if (isEdit) {
      const newPassword = new FormData(event.currentTarget).get("newPassword");
      if (newPassword) payload.newPassword = newPassword;
    } else {
      payload.ownerName = form.ownerName.trim();
      payload.ownerEmail = form.ownerEmail.trim().toLowerCase();
    }

    onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Building2 size={21} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isEdit ? "Edit Institute" : "Create New Institute"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {isEdit
                  ? "Update institute information"
                  : "Create an institute and its owner account"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="max-h-[70vh] space-y-6 overflow-y-auto p-6">
            <div>
              <h3 className="mb-4 text-sm font-bold text-slate-800">
                Institute Information
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Institute Name *
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter institute name"
                    className={inputClass}
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-red-500">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Institute Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="institute@example.com"
                    className={inputClass}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-500">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Phone Number
                  </label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                    className={inputClass}
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-red-500">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Institute Type
                  </label>
                  <select
                    name="instituteType"
                    value={form.instituteType}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="COACHING">Coaching</option>
                    <option value="TUITION">Tuition</option>
                    <option value="COMPUTER_INSTITUTE">
                      Computer Institute
                    </option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    City
                  </label>
                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    State
                  </label>
                  <input
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Address
                  </label>
                  <input
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Enter address"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {isEdit && (
              <div>
                <label htmlFor="newPassword" className="text-xs font-semibold text-slate-700">
                  New Password (optional)
                </label>
                <input
                  id="newPassword"
                  type="password"
                  name="newPassword"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  placeholder="Enter at least 8 characters"
                  aria-describedby="owner-password-help"
                  className={inputClass}
                />
                <p id="owner-password-help" className="mt-2 text-xs text-slate-500">
                  The owner can sign in with their existing owner email and this password.
                  Leave blank to keep the current password.
                </p>
              </div>
            )}

            {!isEdit && (
              <div className="border-t border-slate-100 pt-5">
                <h3 className="mb-1 text-sm font-bold text-slate-800">
                  Institute Owner Account
                </h3>

                <p className="mb-4 text-xs text-slate-500">
                  The owner account will be created with a temporary password.
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">
                      Owner Name *
                    </label>
                    <input
                      name="ownerName"
                      value={form.ownerName}
                      onChange={handleChange}
                      placeholder="Enter owner name"
                      className={inputClass}
                    />
                    {errors.ownerName && (
                      <p className="mt-1 text-xs text-red-500">
                        {errors.ownerName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">
                      Owner Email *
                    </label>
                    <input
                      type="email"
                      name="ownerEmail"
                      value={form.ownerEmail}
                      onChange={handleChange}
                      placeholder="owner@example.com"
                      className={inputClass}
                    />
                    {errors.ownerEmail && (
                      <p className="mt-1 text-xs text-red-500">
                        {errors.ownerEmail}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting
                ? "Saving..."
                : isEdit
                  ? "Save Changes"
                  : "Create Institute"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
