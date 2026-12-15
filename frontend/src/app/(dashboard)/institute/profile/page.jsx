"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Save,
  RefreshCw,
  Edit,
  X,
} from "lucide-react";

import instituteProfileService from "@/services/instituteProfileService";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
};

export default function InstituteProfilePage() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await instituteProfileService.getProfile();

      const data = response?.data || response;

      setProfile(data);

      setForm({
        name: data.name || "",
        email: data.email || "",
        phone: data.phone || "",
        address: data.address || "",
        city: data.city || "",
        state: data.state || "",
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load institute profile",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleEdit = () => {
    setSuccess("");
    setError("");
    setEditing(true);
  };

  const handleCancel = () => {
    setForm({
      name: profile?.name || "",
      email: profile?.email || "",
      phone: profile?.phone || "",
      address: profile?.address || "",
      city: profile?.city || "",
      state: profile?.state || "",
    });

    setEditing(false);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await instituteProfileService.updateProfile(form);

      const updatedProfile = response?.data || response;

      setProfile(updatedProfile);

      setForm({
        name: updatedProfile.name || "",
        email: updatedProfile.email || "",
        phone: updatedProfile.phone || "",
        address: updatedProfile.address || "",
        city: updatedProfile.city || "",
        state: updatedProfile.state || "",
      });

      setEditing(false);
      setSuccess("Institute profile updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update institute profile",
      );
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    {
      name: "name",
      label: "Institute Name",
      icon: Building2,
      required: true,
    },
    {
      name: "email",
      label: "Email Address",
      icon: Mail,
      type: "email",
    },
    {
      name: "phone",
      label: "Phone Number",
      icon: Phone,
    },
    {
      name: "address",
      label: "Address",
      icon: MapPin,
    },
    {
      name: "city",
      label: "City",
      icon: MapPin,
    },
    {
      name: "state",
      label: "State",
      icon: MapPin,
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-gray-500">
        <RefreshCw size={20} className="animate-spin" />
        Loading institute profile...
      </div>
    );
  }

  if (!profile && error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <p className="text-sm text-red-700">{error}</p>

        <button
          onClick={fetchProfile}
          className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Institute Profile
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your institute information and contact details.
          </p>
        </div>

        {!editing ? (
          <button
            onClick={handleEdit}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Edit size={16} />
            Edit Profile
          </button>
        ) : (
          <button
            onClick={handleCancel}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <X size={16} />
            Cancel
          </button>
        )}
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Profile Card */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center gap-4 border-b border-gray-100 bg-gray-50 p-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
            <Building2 size={32} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {profile?.name || "Institute"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Institute Code: {profile?.instituteCode || "—"}
            </p>

            <span className="mt-2 inline-flex rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
              {profile?.status || "ACTIVE"}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {fields.map((field) => {
              const Icon = field.icon;

              return (
                <div
                  key={field.name}
                  className={field.name === "address" ? "md:col-span-2" : ""}
                >
                  <label
                    htmlFor={field.name}
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    {field.label}
                    {field.required && (
                      <span className="ml-1 text-red-500">*</span>
                    )}
                  </label>

                  <div className="relative">
                    <Icon
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      id={field.name}
                      name={field.name}
                      type={field.type || "text"}
                      value={form[field.name]}
                      onChange={handleChange}
                      required={field.required}
                      disabled={!editing}
                      placeholder={`Enter ${field.label.toLowerCase()}`}
                      className="w-full rounded-lg border border-gray-200 bg-white py-3 pl-10 pr-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50 disabled:text-gray-600"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Additional Information */}
          <div className="mt-6 grid grid-cols-1 gap-4 rounded-lg bg-gray-50 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-gray-500">Institute Type</p>
              <p className="mt-1 text-sm font-medium text-gray-800">
                {profile?.instituteType || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Created On</p>
              <p className="mt-1 text-sm font-medium text-gray-800">
                {profile?.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString("en-IN")
                  : "—"}
              </p>
            </div>
          </div>

          {editing && (
            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}

                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
