
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Users,
  CreditCard,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  RefreshCw,
  ShieldCheck,
  UserRound,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Loader2,
  Ban,
  Pencil,
} from "lucide-react";

import {
  getInstituteById,
  updateInstituteStatus,
} from "@/services/superAdminInstituteService";

import InstituteStatusBadge from "@/components/institutes/InstituteStatusBadge";

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatCurrency = (amount) => {
  const value = Number(amount ?? 0);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
};

const getSubscriptionStatusClass = (status) => {
  const styles = {
    ACTIVE: "bg-green-100 text-green-700",
    TRIAL: "bg-blue-100 text-blue-700",
    EXPIRED: "bg-red-100 text-red-700",
    SUSPENDED: "bg-orange-100 text-orange-700",
    CANCELLED: "bg-gray-100 text-gray-700",
  };

  return styles[status] || "bg-gray-100 text-gray-700";
};

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-gray-100 p-2 text-gray-600">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-gray-900">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">{value}</h3>
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>

        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

export default function InstituteDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const instituteId = params?.id;

  const [institute, setInstitute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchInstitute = useCallback(async () => {
    if (!instituteId) return;

    try {
      setLoading(true);
      setError("");

      const response = await getInstituteById(instituteId);

      const data =
        response?.institute ||
        response?.data?.institute ||
        response?.data ||
        response;

      setInstitute(data);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to load institute details."
      );
    } finally {
      setLoading(false);
    }
  }, [instituteId]);

  useEffect(() => {
    fetchInstitute();
  }, [fetchInstitute]);

  const handleStatusChange = async (newStatus) => {
    if (!institute?.id || updatingStatus) return;

    const confirmed = window.confirm(
      `Are you sure you want to change institute status to ${newStatus}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingStatus(true);
      setError("");
      setSuccess("");

      await updateInstituteStatus(institute.id, newStatus);

      setInstitute((previous) => ({
        ...previous,
        status: newStatus,
      }));

      setSuccess(`Institute status changed to ${newStatus}.`);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Unable to update institute status."
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-indigo-600" size={32} />
          <p className="mt-3 text-sm text-gray-500">
            Loading institute details...
          </p>
        </div>
      </div>
    );
  }

  if (error && !institute) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <AlertCircle className="mx-auto text-red-600" size={32} />
        <h2 className="mt-3 text-lg font-semibold text-gray-900">
          Institute not found
        </h2>
        <p className="mt-1 text-sm text-red-600">{error}</p>

        <div className="mt-5 flex justify-center gap-3">
          <button
            onClick={fetchInstitute}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Retry
          </button>

          <Link
            href="/super-admin/institutes"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Back to Institutes
          </Link>
        </div>
      </div>
    );
  }

  if (!institute) return null;

  const users = institute.users || [];
  const subscriptions = institute.subscriptions || [];
  const counts = institute._count || {};

  const owner =
    users.find((user) => user.role === "OWNER") || null;

  const activeSubscription =
    subscriptions.find(
      (subscription) =>
        subscription.status === "ACTIVE" ||
        subscription.status === "TRIAL"
    ) || null;

  const statusActions = {
    ACTIVE: [
      { label: "Suspend Institute", status: "SUSPENDED", icon: Ban },
      { label: "Deactivate Institute", status: "INACTIVE", icon: XCircle },
    ],
    INACTIVE: [
      { label: "Activate Institute", status: "ACTIVE", icon: CheckCircle2 },
      { label: "Suspend Institute", status: "SUSPENDED", icon: Ban },
    ],
    SUSPENDED: [
      { label: "Activate Institute", status: "ACTIVE", icon: CheckCircle2 },
      { label: "Deactivate Institute", status: "INACTIVE", icon: XCircle },
    ],
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/super-admin/institutes"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600"
          >
            <ArrowLeft size={16} />
            Back to Institutes
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">
              {institute.name}
            </h1>
            <InstituteStatusBadge status={institute.status} />
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Institute Code: {institute.instituteCode || "—"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchInstitute}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <Link
            href={`/super-admin/institutes?edit=${institute.id}`}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Pencil size={16} />
            Edit Institute
          </Link>
        </div>
      </div>

      {/* Feedback */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Users"
          value={counts.users ?? users.length}
          description="Institute owner and staff accounts"
          icon={Users}
        />

        <StatCard
          title="Total Subscriptions"
          value={counts.subscriptions ?? subscriptions.length}
          description="Subscription records"
          icon={CreditCard}
        />

        <StatCard
          title="Institute Status"
          value={institute.status || "—"}
          description="Current platform access status"
          icon={ShieldCheck}
        />

        <StatCard
          title="Institute Type"
          value={(institute.instituteType || "—").replaceAll("_", " ")}
          description="Registered institute category"
          icon={Building2}
        />
      </div>

      {/* Institute Information */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm xl:col-span-2">
          <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
            <Building2 className="text-indigo-600" size={20} />
            <h2 className="font-semibold text-gray-900">
              Institute Information
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <InfoItem
              icon={Building2}
              label="Institute Name"
              value={institute.name}
            />

            <InfoItem
              icon={ShieldCheck}
              label="Institute Code"
              value={institute.instituteCode}
            />

            <InfoItem
              icon={Mail}
              label="Email Address"
              value={institute.email}
            />

            <InfoItem
              icon={Phone}
              label="Phone Number"
              value={institute.phone}
            />

            <InfoItem
              icon={MapPin}
              label="City"
              value={institute.city}
            />

            <InfoItem
              icon={MapPin}
              label="State"
              value={institute.state}
            />

            <InfoItem
              icon={Building2}
              label="Institute Type"
              value={(institute.instituteType || "—").replaceAll("_", " ")}
            />

            <InfoItem
              icon={CalendarDays}
              label="Created On"
              value={formatDateTime(institute.createdAt)}
            />

            <InfoItem
              icon={MapPin}
              label="Full Address"
              value={institute.address}
            />
          </div>
        </section>

        {/* Owner Information */}
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
            <UserRound className="text-indigo-600" size={20} />
            <h2 className="font-semibold text-gray-900">
              Owner Information
            </h2>
          </div>

          {owner ? (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-indigo-700">
                  {owner.name?.charAt(0)?.toUpperCase() || "O"}
                </div>

                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-gray-900">
                    {owner.name}
                  </h3>
                  <p className="text-xs text-gray-500">Institute Owner</p>
                </div>
              </div>

              <InfoItem
                icon={Mail}
                label="Owner Email"
                value={owner.email}
              />

              <InfoItem
                icon={ShieldCheck}
                label="Account Status"
                value={owner.isActive ? "Active" : "Inactive"}
              />

              <InfoItem
                icon={Clock}
                label="Last Login"
                value={formatDateTime(owner.lastLoginAt)}
              />

              {owner.mustChangePassword && (
                <div className="rounded-lg bg-orange-50 p-3 text-xs text-orange-700">
                  Owner must change the temporary password on next login.
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              No owner account found for this institute.
            </p>
          )}
        </section>
      </div>

      {/* Subscription History */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold text-gray-900">
              Subscription History
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              All subscription records for this institute
            </p>
          </div>

          {activeSubscription && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-700">
              <CheckCircle2 size={15} />
              Current: {activeSubscription.plan?.name || "Subscription"}
            </span>
          )}
        </div>

        {subscriptions.length === 0 ? (
          <div className="p-10 text-center">
            <CreditCard className="mx-auto text-gray-300" size={35} />
            <p className="mt-3 text-sm font-medium text-gray-700">
              No subscription history
            </p>
            <p className="mt-1 text-xs text-gray-500">
              This institute does not have any subscription records yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Plan</th>
                  <th className="px-5 py-3 font-semibold">Amount</th>
                  <th className="px-5 py-3 font-semibold">Start Date</th>
                  <th className="px-5 py-3 font-semibold">End Date</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {subscriptions.map((subscription) => (
                  <tr key={subscription.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">
                        {subscription.plan?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {subscription.plan?.slug || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-900">
                      {formatCurrency(subscription.amount)}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(subscription.startDate)}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(subscription.endDate)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getSubscriptionStatusClass(
                          subscription.status
                        )}`}
                      >
                        {subscription.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Institute Users */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900">Institute Users</h2>
          <p className="mt-1 text-sm text-gray-500">
            Owner, admin and staff accounts associated with this institute
          </p>
        </div>

        {users.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="mx-auto text-gray-300" size={35} />
            <p className="mt-3 text-sm font-medium text-gray-700">
              No users found
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">User</th>
                  <th className="px-5 py-3 font-semibold">Email</th>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Last Login</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 font-semibold text-gray-600">
                          {user.name?.charAt(0)?.toUpperCase() || "U"}
                        </div>
                        <span className="font-medium text-gray-900">
                          {user.name}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {user.email}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                        {user.role}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          user.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDateTime(user.lastLoginAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Status Management */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="font-semibold text-gray-900">
            Institute Status Management
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage this institute's platform access status.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {(statusActions[institute.status] || []).map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.status}
                onClick={() => handleStatusChange(action.status)}
                disabled={updatingStatus}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                  action.status === "ACTIVE"
                    ? "bg-green-600 text-white hover:bg-green-700"
                    : action.status === "SUSPENDED"
                      ? "bg-orange-600 text-white hover:bg-orange-700"
                      : "bg-red-600 text-white hover:bg-red-700"
                }`}
              >
                {updatingStatus ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <Icon size={16} />
                )}
                {action.label}
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-xs text-gray-500">
          Current status: <strong>{institute.status}</strong>
        </p>
      </section>
    </div>
  );
}