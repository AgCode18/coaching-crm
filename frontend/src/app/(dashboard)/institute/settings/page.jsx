"use client";

import { useEffect, useState } from "react";
import {
  Settings,
  CalendarCheck,
  IndianRupee,
  Bell,
  Save,
  RotateCcw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Globe,
} from "lucide-react";

import instituteSettingsService from "@/services/instituteSettingsService";
import PaymentGatewaySettings from "@/components/institutes/PaymentGatewaySettings";

const tabs = [
  { id: "general", label: "General", icon: Settings },
  { id: "attendance", label: "Attendance", icon: CalendarCheck },
  { id: "fees", label: "Fees", icon: IndianRupee },
  { id: "notifications", label: "Notifications", icon: Bell },
];

const defaultSettings = {
  timezone: "Asia/Kolkata",
  currency: "INR",
  dateFormat: "DD-MM-YYYY",
  timeFormat: "12H",
  weekStartsOn: "MONDAY",
  allowBackdatedAttendance: false,
  requireAttendanceRemarks: false,
  allowPartialPayments: true,
  sendFeeReminders: true,
  reminderDaysBefore: 3,
  inAppNotifications: true,
  emailNotifications: false,
  smsNotifications: false,
};

function Toggle({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-gray-100 last:border-0">
      <div>
        <p className="text-sm font-semibold text-gray-800">{label}</p>
        <p className="text-xs text-gray-500 mt-1">{description}</p>
      </div>

      <button
        type="button"
        onClick={() => onChange(!checked)}
        aria-pressed={checked}
        className={`relative w-12 h-6 rounded-full transition-colors shrink-0 ${
          checked ? "bg-blue-600" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
            checked ? "translate-x-7" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

function InputField({ label, value, onChange, type = "text", min, max }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>

      <input
        type={type}
        value={value ?? ""}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
    </div>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>

      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function InstituteSettingsPage() {
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState(defaultSettings);
  const [originalSettings, setOriginalSettings] = useState(defaultSettings);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  const unwrap = (response) =>
    response?.data?.data ?? response?.data ?? response ?? {};

  const fetchSettings = async () => {
    try {
      setLoading(true);

      const response = await instituteSettingsService.getSettings();

      const data = unwrap(response);

      const merged = {
        ...defaultSettings,
        ...data,
      };

      setSettings(merged);
      setOriginalSettings(merged);
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.message || "Unable to load institute settings.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const updateField = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const sectionFields = {
    general: [
      "timezone",
      "currency",
      "dateFormat",
      "timeFormat",
      "weekStartsOn",
    ],
    attendance: ["allowBackdatedAttendance", "requireAttendanceRemarks"],
    fees: ["allowPartialPayments", "sendFeeReminders", "reminderDaysBefore"],
    notifications: [
      "inAppNotifications",
      "emailNotifications",
      "smsNotifications",
    ],
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage({ type: "", text: "" });

      const fields = sectionFields[activeTab];

      const payload = {};

      fields.forEach((field) => {
        payload[field] = settings[field];
      });

      if (activeTab === "fees") {
        payload.reminderDaysBefore = Number(payload.reminderDaysBefore);
      }

      let response;

      switch (activeTab) {
        case "general":
          response =
            await instituteSettingsService.updateGeneralSettings(payload);
          break;

        case "attendance":
          response =
            await instituteSettingsService.updateAttendanceSettings(payload);
          break;

        case "fees":
          response = await instituteSettingsService.updateFeeSettings(payload);
          break;

        case "notifications":
          response =
            await instituteSettingsService.updateNotificationSettings(payload);
          break;

        default:
          return;
      }

      const updated = unwrap(response);

      const merged = {
        ...settings,
        ...updated,
      };

      setSettings(merged);
      setOriginalSettings(merged);

      setMessage({
        type: "success",
        text: "Settings saved successfully.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to save settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const confirmed = window.confirm(
      `Are you sure you want to reset ${activeTab} settings to default values?`,
    );

    if (!confirmed) return;

    try {
      setResetting(true);
      setMessage({ type: "", text: "" });

      const response = await instituteSettingsService.resetSettings(activeTab);

      const updated = unwrap(response);

      const merged = {
        ...settings,
        ...updated,
      };

      setSettings(merged);
      setOriginalSettings(merged);

      setMessage({
        type: "success",
        text: `${activeTab} settings restored successfully.`,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to reset settings.",
      });
    } finally {
      setResetting(false);
    }
  };

  const hasChanges = sectionFields[activeTab]?.some(
    (field) => String(settings[field]) !== String(originalSettings[field]),
  );

  const renderGeneralSettings = () => (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-5">
        <Globe className="text-blue-600" size={22} />
        <div>
          <h3 className="font-semibold text-gray-900">General Preferences</h3>
          <p className="text-sm text-gray-500">
            Configure your institute's regional preferences.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <SelectField
          label="Timezone"
          value={settings.timezone}
          onChange={(v) => updateField("timezone", v)}
          options={[
            { label: "India Standard Time", value: "Asia/Kolkata" },
            { label: "UTC", value: "UTC" },
            { label: "Dubai", value: "Asia/Dubai" },
            { label: "London", value: "Europe/London" },
            { label: "New York", value: "America/New_York" },
          ]}
        />

        <SelectField
          label="Currency"
          value={settings.currency}
          onChange={(v) => updateField("currency", v)}
          options={[
            { label: "Indian Rupee (INR)", value: "INR" },
            { label: "US Dollar (USD)", value: "USD" },
            { label: "Euro (EUR)", value: "EUR" },
            { label: "British Pound (GBP)", value: "GBP" },
            { label: "UAE Dirham (AED)", value: "AED" },
          ]}
        />

        <SelectField
          label="Date Format"
          value={settings.dateFormat}
          onChange={(v) => updateField("dateFormat", v)}
          options={[
            { label: "DD-MM-YYYY", value: "DD-MM-YYYY" },
            { label: "MM-DD-YYYY", value: "MM-DD-YYYY" },
            { label: "YYYY-MM-DD", value: "YYYY-MM-DD" },
          ]}
        />

        <SelectField
          label="Time Format"
          value={settings.timeFormat}
          onChange={(v) => updateField("timeFormat", v)}
          options={[
            { label: "12 Hour", value: "12H" },
            { label: "24 Hour", value: "24H" },
          ]}
        />

        <SelectField
          label="Week Starts On"
          value={settings.weekStartsOn}
          onChange={(v) => updateField("weekStartsOn", v)}
          options={[
            { label: "Monday", value: "MONDAY" },
            { label: "Sunday", value: "SUNDAY" },
            { label: "Saturday", value: "SATURDAY" },
          ]}
        />
      </div>
    </div>
  );

  const renderAttendanceSettings = () => (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <CalendarCheck className="text-blue-600" size={22} />
        <div>
          <h3 className="font-semibold text-gray-900">
            Attendance Preferences
          </h3>
          <p className="text-sm text-gray-500">
            Manage attendance marking rules.
          </p>
        </div>
      </div>

      <Toggle
        label="Allow Backdated Attendance"
        description="Allow staff to mark attendance for previous dates."
        checked={settings.allowBackdatedAttendance}
        onChange={(v) => updateField("allowBackdatedAttendance", v)}
      />

      <Toggle
        label="Require Attendance Remarks"
        description="Require remarks when marking attendance."
        checked={settings.requireAttendanceRemarks}
        onChange={(v) => updateField("requireAttendanceRemarks", v)}
      />
    </div>
  );

  const renderFeeSettings = () => (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <IndianRupee className="text-blue-600" size={22} />
        <div>
          <h3 className="font-semibold text-gray-900">Fee Preferences</h3>
          <p className="text-sm text-gray-500">
            Configure fee collection and reminder preferences.
          </p>
        </div>
      </div>

      <Toggle
        label="Allow Partial Payments"
        description="Allow students to pay fees in multiple installments."
        checked={settings.allowPartialPayments}
        onChange={(v) => updateField("allowPartialPayments", v)}
      />

      <Toggle
        label="Enable Fee Reminders"
        description="Enable reminders for upcoming fee due dates."
        checked={settings.sendFeeReminders}
        onChange={(v) => updateField("sendFeeReminders", v)}
      />

      {settings.sendFeeReminders && (
        <div className="mt-5 max-w-sm">
          <InputField
            label="Reminder Days Before Due Date"
            type="number"
            min="0"
            max="30"
            value={settings.reminderDaysBefore}
            onChange={(v) => updateField("reminderDaysBefore", v)}
          />
          <p className="text-xs text-gray-500 mt-2">
            Set how many days before the due date a reminder should be
            triggered.
          </p>
        </div>
      )}
    </div>
  );

  const renderNotificationSettings = () => (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <Bell className="text-blue-600" size={22} />
        <div>
          <h3 className="font-semibold text-gray-900">
            Notification Preferences
          </h3>
          <p className="text-sm text-gray-500">
            Choose how your institute receives notifications.
          </p>
        </div>
      </div>

      <Toggle
        label="In-App Notifications"
        description="Receive notifications inside the institute dashboard."
        checked={settings.inAppNotifications}
        onChange={(v) => updateField("inAppNotifications", v)}
      />

      <Toggle
        label="Email Notifications"
        description="Enable email notifications for institute updates."
        checked={settings.emailNotifications}
        onChange={(v) => updateField("emailNotifications", v)}
      />

      <Toggle
        label="SMS Notifications"
        description="Enable SMS notifications where an SMS provider is configured."
        checked={settings.smsNotifications}
        onChange={(v) => updateField("smsNotifications", v)}
      />
    </div>
  );

  const renderActiveSection = () => {
    switch (activeTab) {
      case "general":
        return renderGeneralSettings();
      case "attendance":
        return renderAttendanceSettings();
      case "fees":
        return renderFeeSettings();
      case "notifications":
        return renderNotificationSettings();
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-100 rounded-xl">
            <Settings className="text-blue-600" size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Institute Settings
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage your institute preferences and configurations.
            </p>
          </div>
        </div>
      </div>

      {/* Message */}
      {message.text && (
        <div
          className={`flex items-center gap-2 p-4 rounded-xl text-sm ${
            message.type === "success"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          {message.text}
        </div>
      )}

      {/* Settings Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="bg-white rounded-2xl border border-gray-100 p-3 h-fit">
          <p className="px-3 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Settings
          </p>

          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setMessage({ type: "", text: "" });
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium mb-1 transition ${
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                <Icon size={18} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-100 p-5 md:p-7">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {tabs.find((tab) => tab.id === activeTab)?.label} Settings
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Configure your preferences below.
              </p>
            </div>

            <Clock className="text-gray-400" size={22} />
          </div>

          {renderActiveSection()}

          {activeTab === "fees" && <PaymentGatewaySettings />}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-6 mt-8">
            <button
              type="button"
              onClick={handleReset}
              disabled={resetting || saving}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
            >
              {resetting ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <RotateCcw size={17} />
              )}
              Reset Defaults
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={!hasChanges || saving || resetting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
