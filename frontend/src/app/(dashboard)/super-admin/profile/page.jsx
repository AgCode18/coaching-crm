
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  ShieldCheck,
  LockKeyhole,
  Save,
  RefreshCw,
  Eye,
  EyeOff,
} from "lucide-react";

import {
  getSuperAdminProfile,
  updateSuperAdminProfile,
  changeSuperAdminPassword,
} from "@/services/superAdminProfileService";

// Common input styling
const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-900 caret-blue-600 outline-none placeholder:font-normal placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition [color-scheme:light] [&:-webkit-autofill]:[-webkit-text-fill-color:#111827]";

const getProfileData = (response) => {
  const data = response?.data ?? response;
  return data?.profile ?? data?.superAdmin ?? data?.admin ?? data;
};

function ProfileInput({
  label,
  icon: Icon,
  value,
  onChange,
  type = "text",
  disabled = false,
  placeholder,
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700">
        {label}
      </label>

      <div className="relative">
        {Icon && (
          <Icon
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
        )}

        <input
          type={type}
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          className={`${inputClass} ${Icon ? "pl-10" : ""
            } disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500`}
        />
      </div>
    </div>
  );
}

function PasswordInput({
  label,
  value,
  onChange,
  visible,
  onToggle,
  placeholder,
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700">
        {label}
      </label>

      <div className="relative">
        <LockKeyhole
          size={17}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        />

        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete="off"
          className={`${inputClass} pl-10 pr-11`}
        />

        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

export default function MyProfilePage() {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
  });

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [visiblePasswords, setVisiblePasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getSuperAdminProfile();
      const data = getProfileData(response);

      setProfile({
        name: data?.name || "",
        email: data?.email || "",
      });
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to load profile details."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleProfileChange = (field, value) => {
    setProfile((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handlePasswordChange = (field, value) => {
    setPasswords((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const togglePasswordVisibility = (field) => {
    setVisiblePasswords((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!profile.name.trim() || !profile.email.trim()) {
      setError("Name and email are required.");
      return;
    }

    setSavingProfile(true);

    try {
      const response = await updateSuperAdminProfile({
        name: profile.name.trim(),
        email: profile.email.trim(),
      });

      const updated = getProfileData(response);

      if (updated?.name || updated?.email) {
        setProfile({
          name: updated.name || profile.name,
          email: updated.email || profile.email,
        });
      }

      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      !passwords.currentPassword ||
      !passwords.newPassword ||
      !passwords.confirmPassword
    ) {
      setError("Please fill in all password fields.");
      return;
    }

    if (passwords.newPassword.length < 12) {
      setError("New password must be at least 12 characters long.");
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (passwords.currentPassword === passwords.newPassword) {
      setError("New password must be different from current password.");
      return;
    }

    setSavingPassword(true);

    try {
      await changeSuperAdminPassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });

      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setVisiblePasswords({
        current: false,
        new: false,
        confirm: false,
      });

      setSuccess("Password changed successfully.");
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to change password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const initials = profile.name
    ? profile.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
    : "SA";

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <RefreshCw size={18} className="animate-spin" />
          Loading profile...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your Super Admin account information and password.
        </p>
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

      {/* Profile Overview */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="h-28 bg-gradient-to-r from-blue-700 to-indigo-600" />

        <div className="px-6 pb-6">
          <div className="-mt-11 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-blue-100 text-2xl font-bold text-blue-700 shadow-sm">
                {initials}
              </div>

              <div className="pb-1">
                <h2 className="text-xl font-bold text-gray-900">
                  {profile.name || "Super Admin"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {profile.email}
                </p>
              </div>
            </div>

            <span className="mb-1 inline-flex w-fit items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
              <ShieldCheck size={15} />
              Super Admin
            </span>
          </div>
        </div>
      </div>

      {/* Personal Information */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
            <UserRound size={20} />
          </div>

          <div>
            <h2 className="font-semibold text-gray-900">
              Personal Information
            </h2>
            <p className="text-sm text-gray-500">
              Update your account details.
            </p>
          </div>
        </div>

        <form onSubmit={handleUpdateProfile} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <ProfileInput
              label="Full Name"
              icon={UserRound}
              value={profile.name}
              onChange={(e) =>
                handleProfileChange("name", e.target.value)
              }
              placeholder="Enter your full name"
            />

            <ProfileInput
              label="Email Address"
              icon={Mail}
              type="email"
              value={profile.email}
              onChange={(e) =>
                handleProfileChange("email", e.target.value)
              }
              placeholder="Enter your email address"
            />
          </div>

          <div className="flex justify-end border-t border-gray-100 pt-5">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save size={16} />
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>

      {/* Change Password */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-lg bg-purple-50 p-2.5 text-purple-600">
            <LockKeyhole size={20} />
          </div>

          <div>
            <h2 className="font-semibold text-gray-900">
              Change Password
            </h2>
            <p className="text-sm text-gray-500">
              Choose a strong password to protect your account.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <PasswordInput
              label="Current Password"
              value={passwords.currentPassword}
              onChange={(e) =>
                handlePasswordChange("currentPassword", e.target.value)
              }
              visible={visiblePasswords.current}
              onToggle={() => togglePasswordVisibility("current")}
              placeholder="Enter current password"
            />

            <div className="hidden md:block" />

            <PasswordInput
              label="New Password"
              value={passwords.newPassword}
              onChange={(e) =>
                handlePasswordChange("newPassword", e.target.value)
              }
              visible={visiblePasswords.new}
              onToggle={() => togglePasswordVisibility("new")}
              placeholder="Enter new password"
            />

            <PasswordInput
              label="Confirm New Password"
              value={passwords.confirmPassword}
              onChange={(e) =>
                handlePasswordChange("confirmPassword", e.target.value)
              }
              visible={visiblePasswords.confirm}
              onToggle={() => togglePasswordVisibility("confirm")}
              placeholder="Confirm new password"
            />
          </div>

          <p className="text-xs text-gray-500">
            Use at least 12 characters for your new password.
          </p>

          <div className="flex justify-end border-t border-gray-100 pt-5">
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              <LockKeyhole size={16} />
              {savingPassword ? "Updating..." : "Change Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
