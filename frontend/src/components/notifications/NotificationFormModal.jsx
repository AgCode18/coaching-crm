"use client";

import { useEffect, useState } from "react";
import { X, Send, Bell } from "lucide-react";

const initialForm = {
  title: "",
  message: "",
  type: "INFO",
  priority: "NORMAL",
  targetType: "ALL",
  instituteId: "",
  expiresAt: "",
};

export default function NotificationFormModal({
  open,
  onClose,
  onSubmit,
  institutes = [],
  saving = false,
}) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setForm(initialForm);
      setError("");
    }
  }, [open]);

  if (!open) return null;

  const handleChange = (key, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim() || !form.message.trim()) {
      setError("Title and message are required.");
      return;
    }

    if (form.targetType === "SELECTED" && !form.instituteId) {
      setError("Please select an institute.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      message: form.message.trim(),
      type: form.type,
      priority: form.priority,
      targetType: form.targetType,
      instituteId: form.targetType === "SELECTED" ? form.instituteId : null,
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to create notification.",
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
              <Bell size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Create Notification
              </h2>
              <p className="text-xs text-gray-500">
                Send an announcement to institutes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Notification Title *
            </label>
            <input
              value={form.title}
              onChange={(e) => handleChange("title", e.target.value)}
              maxLength={150}
              placeholder="Enter notification title"
              className="w-full rounded-lg text-black border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Message *
            </label>
            <textarea
              rows={4}
              value={form.message}
              onChange={(e) => handleChange("message", e.target.value)}
              placeholder="Write your notification message..."
              className="w-full rounded-lg  text-black border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Notification Type
              </label>
              <select
                value={form.type}
                onChange={(e) => handleChange("type", e.target.value)}
                className="w-full rounded-lg text-black border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="INFO">Info</option>
                <option value="SUCCESS">Success</option>
                <option value="WARNING">Warning</option>
                <option value="ERROR">Error</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => handleChange("priority", e.target.value)}
                className="w-full text-black rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="LOW">Low</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Send To
            </label>
            <select
              value={form.targetType}
              onChange={(e) => {
                handleChange("targetType", e.target.value);
                handleChange("instituteId", "");
              }}
              className="w-full text-black rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="ALL">All Active Institutes</option>
              <option value="SELECTED">Specific Institute</option>
            </select>
          </div>

          {form.targetType === "SELECTED" && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Select Institute *
              </label>
              <select
                value={form.instituteId}
                onChange={(e) => handleChange("instituteId", e.target.value)}
                className="w-full text-black rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              >
                <option value="">Choose an institute</option>
                {institutes.map((institute) => (
                  <option key={institute.id} value={institute.id}>
                    {institute.name} ({institute.instituteCode})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Expiry Date (Optional)
            </label>
            <input
              type="datetime-local"
              value={form.expiresAt}
              onChange={(e) => handleChange("expiresAt", e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              className="w-full text-black rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Send size={16} />
              {saving ? "Creating..." : "Create Notification"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
