
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Globe,
  ShieldCheck,
  Wrench,
  Save,
  RefreshCw,
  Mail,
  Phone,
  Image,
  Building2,
  Clock,
  IndianRupee,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

import {
  getPlatformSettings,
  updatePlatformSetting,
  getMaintenanceSettings,
  updateMaintenanceSettings,
} from "@/services/superAdminPlatformSettingService";

const tabs = [
  { id: "general", label: "General Settings", icon: Globe },
  { id: "maintenance", label: "Maintenance", icon: Wrench },
  { id: "security", label: "Security", icon: ShieldCheck },
];

const defaultSettings = {
  platform_name: "Coaching CRM",
  platform_logo_url: "",
  support_email: "support@example.com",
  support_phone: "",
  timezone: "Asia/Kolkata",
  currency: "INR",
  max_login_attempts: "5",
  session_duration_minutes: "60",
  min_password_length: "8",
};

// Common input styling to ensure visible text across browsers.
const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-900 caret-blue-600 outline-none placeholder:font-normal placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition [color-scheme:light] [&:-webkit-autofill]:[-webkit-text-fill-color:#111827]";

const settingFields = {
  general: [
    {
      key: "platform_name",
      label: "Platform Name",
      description: "Name displayed across the platform.",
      placeholder: "Enter platform name",
      icon: Building2,
      type: "text",
    },
    {
      key: "platform_logo_url",
      label: "Platform Logo URL",
      description: "Public URL of your platform logo.",
      placeholder: "https://example.com/logo.png",
      icon: Image,
      type: "url",
    },
    {
      key: "support_email",
      label: "Support Email",
      description: "Email address used for customer support.",
      placeholder: "support@example.com",
      icon: Mail,
      type: "email",
    },
    {
      key: "support_phone",
      label: "Support Phone",
      description: "Contact number displayed to users.",
      placeholder: "Enter support phone",
      icon: Phone,
      type: "text",
    },
    {
      key: "timezone",
      label: "Platform Timezone",
      description: "Timezone used for platform date and time settings.",
      placeholder: "Asia/Kolkata",
      icon: Clock,
      type: "text",
    },
    {
      key: "currency",
      label: "Default Currency",
      description: "Currency used for platform subscription pricing.",
      placeholder: "INR",
      icon: IndianRupee,
      type: "text",
    },
  ],
  security: [
    {
      key: "max_login_attempts",
      label: "Maximum Login Attempts",
      description: "Maximum unsuccessful login attempts allowed.",
      placeholder: "5",
      type: "number",
      min: 1,
      max: 20,
    },
    {
      key: "session_duration_minutes",
      label: "Session Duration (Minutes)",
      description: "Configured duration for an admin session.",
      placeholder: "60",
      type: "number",
      min: 5,
      max: 1440,
    },
    {
      key: "min_password_length",
      label: "Minimum Password Length",
      description: "Minimum number of characters required for passwords.",
      placeholder: "8",
      type: "number",
      min: 8,
      max: 128,
    },
  ],
};

const getResponseData = (response) => response?.data ?? response ?? {};

const extractSettings = (response) => {
  const data = getResponseData(response);

  if (Array.isArray(data)) return data;

  return (
    data?.settings ||
    data?.items ||
    data?.records ||
    data?.data ||
    []
  );
};

const getSettingValue = (settings, key, fallback) => {
  const setting = settings.find((item) => item.key === key);
  return setting?.value ?? fallback;
};

function SettingInput({ field, value, onChange }) {
  const Icon = field.icon;

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-800">
        {field.label}
      </label>

      <div className="relative">
        {Icon && (
          <Icon
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
        )}

        <input
          type={field.type}
          value={value ?? ""}
          min={field.min}
          max={field.max}
          onChange={(e) => onChange(field.key, e.target.value)}
          placeholder={field.placeholder}
          className={`${inputClass} ${Icon ? "pl-10" : ""}`}
        />
      </div>

      <p className="mt-1.5 text-xs text-gray-500">
        {field.description}
      </p>
    </div>
  );
}

function SectionCard({ title, description, icon: Icon, children }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-gray-100 p-5">
        <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
          <Icon size={20} />
        </div>

        <div>
          <h2 className="font-semibold text-gray-900">{title}</h2>
          <p className="mt-0.5 text-sm text-gray-500">{description}</p>
        </div>
      </div>

      <div className="space-y-5 p-5">{children}</div>
    </div>
  );
}

export default function PlatformSettingsPage() {
  const [activeTab, setActiveTab] = useState("general");

  const [settings, setSettings] = useState(defaultSettings);

  const [maintenance, setMaintenance] = useState({
    enabled: false,
    message: "Platform is currently under scheduled maintenance.",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [settingsResponse, maintenanceResponse] = await Promise.all([
        getPlatformSettings(),
        getMaintenanceSettings(),
      ]);

      const settingsRows = extractSettings(settingsResponse);

      setSettings({
        platform_name: getSettingValue(
          settingsRows,
          "platform_name",
          defaultSettings.platform_name
        ),
        platform_logo_url: getSettingValue(
          settingsRows,
          "platform_logo_url",
          defaultSettings.platform_logo_url
        ),
        support_email: getSettingValue(
          settingsRows,
          "support_email",
          defaultSettings.support_email
        ),
        support_phone: getSettingValue(
          settingsRows,
          "support_phone",
          defaultSettings.support_phone
        ),
        timezone: getSettingValue(
          settingsRows,
          "timezone",
          defaultSettings.timezone
        ),
        currency: getSettingValue(
          settingsRows,
          "currency",
          defaultSettings.currency
        ),
        max_login_attempts: getSettingValue(
          settingsRows,
          "max_login_attempts",
          defaultSettings.max_login_attempts
        ),
        session_duration_minutes: getSettingValue(
          settingsRows,
          "session_duration_minutes",
          defaultSettings.session_duration_minutes
        ),
        min_password_length: getSettingValue(
          settingsRows,
          "min_password_length",
          defaultSettings.min_password_length
        ),
      });

      const maintenanceData = getResponseData(maintenanceResponse);

      setMaintenance({
        enabled:
          maintenanceData?.enabled === true ||
          maintenanceData?.enabled === "true",
        message:
          maintenanceData?.message ||
          "Platform is currently under scheduled maintenance.",
      });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Unable to load platform settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSettingChange = (key, value) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSaveCategory = async (category) => {
    setError("");
    setSuccess("");

    const fields = settingFields[category];

    if (!fields) return;

    for (const field of fields) {
      const value = settings[field.key];

      if (value === undefined || String(value).trim() === "") {
        setError(`${field.label} is required.`);
        return;
      }

      if (field.type === "email") {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(value)) {
          setError("Please enter a valid support email address.");
          return;
        }
      }

      if (field.type === "number") {
        const number = Number(value);

        if (
          !Number.isInteger(number) ||
          number < field.min ||
          number > field.max
        ) {
          setError(
            `${field.label} must be between ${field.min} and ${field.max}.`
          );
          return;
        }
      }
    }

    setSaving(true);

    try {
      for (const field of fields) {
        await updatePlatformSetting(
          field.key,
          String(settings[field.key]).trim()
        );
      }

      setSuccess(
        `${category === "general" ? "General" : "Security"} settings saved successfully.`
      );

      await loadSettings();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Unable to save settings. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMaintenance = async () => {
    setError("");
    setSuccess("");

    if (!maintenance.message.trim()) {
      setError("Maintenance message is required.");
      return;
    }

    setSaving(true);

    try {
      await updateMaintenanceSettings({
        enabled: maintenance.enabled,
        message: maintenance.message.trim(),
      });

      setSuccess("Maintenance settings saved successfully.");
      await loadSettings();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Unable to update maintenance settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setError("");
    setSuccess("");
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <RefreshCw size={18} className="animate-spin" />
          Loading platform settings...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Platform Settings
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure general platform preferences, maintenance and security.
          </p>
        </div>

        <button
          onClick={loadSettings}
          disabled={loading || saving}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      {/* Tabs */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white p-2">
        <div className="flex min-w-max gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${active
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                  }`}
              >
                <Icon size={17} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* General Settings */}
      {activeTab === "general" && (
        <SectionCard
          title="General Platform Information"
          description="Manage your platform identity and contact information."
          icon={Globe}
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {settingFields.general.map((field) => (
              <SettingInput
                key={field.key}
                field={field}
                value={settings[field.key]}
                onChange={handleSettingChange}
              />
            ))}
          </div>

          {settings.platform_logo_url && (
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="mb-3 text-sm font-medium text-gray-700">
                Logo Preview
              </p>

              <img
                src={settings.platform_logo_url}
                alt="Platform logo preview"
                className="h-16 max-w-48 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          )}

          <div className="flex justify-end border-t border-gray-100 pt-5">
            <button
              onClick={() => handleSaveCategory("general")}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save General Settings"}
            </button>
          </div>
        </SectionCard>
      )}

      {/* Maintenance Settings */}
      {activeTab === "maintenance" && (
        <SectionCard
          title="Maintenance Mode"
          description="Temporarily restrict institute access during platform maintenance."
          icon={Wrench}
        >
          <div
            className={`flex flex-col justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center ${maintenance.enabled
                ? "border-red-200 bg-red-50"
                : "border-green-200 bg-green-50"
              }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`rounded-lg p-2 ${maintenance.enabled
                    ? "bg-red-100 text-red-600"
                    : "bg-green-100 text-green-600"
                  }`}
              >
                {maintenance.enabled ? (
                  <AlertTriangle size={22} />
                ) : (
                  <CheckCircle2 size={22} />
                )}
              </div>

              <div>
                <h3 className="font-semibold text-gray-900">
                  {maintenance.enabled
                    ? "Maintenance Mode Enabled"
                    : "Platform is Operational"}
                </h3>

                <p className="mt-1 text-sm text-gray-600">
                  {maintenance.enabled
                    ? "Institute access may be restricted while maintenance is active."
                    : "Maintenance mode is currently disabled."}
                </p>
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-3">
              <span className="text-sm font-medium text-gray-700">
                {maintenance.enabled ? "Enabled" : "Disabled"}
              </span>

              <input
                type="checkbox"
                checked={maintenance.enabled}
                onChange={(e) =>
                  setMaintenance((prev) => ({
                    ...prev,
                    enabled: e.target.checked,
                  }))
                }
                className="peer sr-only"
              />

              <span className="relative h-6 w-11 rounded-full bg-gray-300 transition peer-checked:bg-red-600 after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
            </label>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-800">
              Maintenance Message
            </label>

            <textarea
              rows={4}
              value={maintenance.message}
              onChange={(e) =>
                setMaintenance((prev) => ({
                  ...prev,
                  message: e.target.value,
                }))
              }
              placeholder="Enter the message users will see during maintenance..."
              className={`${inputClass} min-h-28 resize-y px-3 py-3`}
            />

            <p className="mt-1.5 text-xs text-gray-500">
              This message can be displayed to users when maintenance mode is enabled.
            </p>
          </div>

          {maintenance.enabled && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <div className="flex items-start gap-2">
                <AlertTriangle size={17} className="mt-0.5 shrink-0" />
                <p>
                  Enabling maintenance mode may restrict institute access.
                  Make sure the backend maintenance middleware is configured
                  to enforce this setting.
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end border-t border-gray-100 pt-5">
            <button
              onClick={handleSaveMaintenance}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save Maintenance Settings"}
            </button>
          </div>
        </SectionCard>
      )}

      {/* Security Settings */}
      {activeTab === "security" && (
        <SectionCard
          title="Security Configuration"
          description="Configure platform login and password security preferences."
          icon={ShieldCheck}
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {settingFields.security.map((field) => (
              <SettingInput
                key={field.key}
                field={field}
                value={settings[field.key]}
                onChange={handleSettingChange}
              />
            ))}
          </div>

          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            <div className="flex items-start gap-2">
              <ShieldCheck size={18} className="mt-0.5 shrink-0" />
              <p>
                These settings are platform configuration values. Make sure
                your authentication and password-validation services enforce
                the configured values.
              </p>
            </div>
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-5">
            <button
              onClick={() => handleSaveCategory("security")}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save Security Settings"}
            </button>
          </div>
        </SectionCard>
      )}
    </div>
  );
}
