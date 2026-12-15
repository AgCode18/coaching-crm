"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Users,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  UserCheck,
  UserX,
  X,
  Mail,
  Phone,
  ShieldCheck,
  Copy,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import instituteStaffService from "@/services/instituteStaffService";

const initialForm = {
  name: "",
  email: "",
  role: "STAFF",
};

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        active ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function StaffModal({ open, onClose, onSubmit, saving, staff }) {
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    setForm(
      staff
        ? {
            name: staff.name || "",
            email: staff.email || "",
            role: staff.role || "STAFF",
          }
        : initialForm,
    );
  }, [staff, open]);

  if (!open) return null;

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {staff ? "Edit Staff Member" : "Add Staff Member"}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              {staff
                ? "Update staff account information"
                : "Create a new institute staff account"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Full Name *
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              minLength={2}
              maxLength={100}
              placeholder="Enter staff name"
              className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Email Address *
            </label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              placeholder="staff@example.com"
              className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Role *
            </label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="STAFF">Staff</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving && <RefreshCw size={15} className="animate-spin" />}
              {saving ? "Saving..." : staff ? "Update Staff" : "Create Staff"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CredentialsModal({ credentials, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!credentials) return null;

  const copyCredentials = async () => {
    const text = `Email: ${credentials.email}\nTemporary Password: ${credentials.temporaryPassword}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600">
          <UserCheck size={28} />
        </div>

        <h2 className="mt-4 text-center text-lg font-bold text-gray-900">
          Staff Created Successfully
        </h2>

        <p className="mt-2 text-center text-sm text-gray-500">
          Share these login credentials securely with the staff member.
        </p>

        <div className="mt-5 space-y-3 rounded-xl bg-gray-50 p-4">
          <div>
            <p className="text-xs text-gray-500">Email</p>
            <p className="mt-1 break-all text-sm font-semibold text-gray-900">
              {credentials.email}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Temporary Password</p>
            <p className="mt-1 break-all font-mono text-sm font-semibold text-gray-900">
              {credentials.temporaryPassword}
            </p>
          </div>
        </div>

        <button
          onClick={copyCredentials}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <Copy size={16} />
          {copied ? "Copied!" : "Copy Credentials"}
        </button>

        <button
          onClick={onClose}
          className="mt-3 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Done
        </button>
      </div>
    </div>
  );
}

export default function InstituteStaffPage() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
    limit: 10,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [credentials, setCredentials] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchStaff = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await instituteStaffService.getStaff({
        page,
        limit: 10,
        search,
        isActive: status,
      });

      const data = response?.data;

      setStaff(Array.isArray(data) ? data : data?.staff || data?.users || []);

      setPagination(
        response?.pagination ||
          data?.pagination || {
            total: 0,
            totalPages: 1,
            limit: 10,
          },
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch staff members");
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  const openCreateModal = () => {
    setSelectedStaff(null);
    setModalOpen(true);
    setError("");
  };

  const openEditModal = (member) => {
    setSelectedStaff(member);
    setModalOpen(true);
    setError("");
  };

  const handleSubmit = async (form) => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (selectedStaff) {
        await instituteStaffService.updateStaff(selectedStaff.id, form);

        setSuccess("Staff member updated successfully.");
      } else {
        const response = await instituteStaffService.createStaff(form);

        const result = response?.data || response;

        const temporaryPassword =
          result.temporaryPassword || result.credentials?.temporaryPassword;

        if (temporaryPassword) {
          setCredentials({
            email: result.email || form.email,
            temporaryPassword,
          });
        }

        setSuccess("Staff member created successfully.");
      }

      setModalOpen(false);
      setSelectedStaff(null);

      await fetchStaff();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save staff member");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (member) => {
    const nextStatus = !member.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${member.name}?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await instituteStaffService.updateStaffStatus(member.id, nextStatus);

      setSuccess(
        `Staff member ${
          nextStatus ? "activated" : "deactivated"
        } successfully.`,
      );

      await fetchStaff();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update staff status");
    }
  };

  const totalPages = Math.max(1, pagination.totalPages || 1);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Staff Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your institute staff members and their access.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Staff
        </button>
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

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Staff</p>
              <h3 className="mt-2 text-2xl font-bold text-gray-900">
                {pagination.total ?? staff.length}
              </h3>
            </div>
            <Users className="text-blue-600" size={25} />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Active on Page</p>
              <h3 className="mt-2 text-2xl font-bold text-green-600">
                {staff.filter((item) => item.isActive).length}
              </h3>
            </div>
            <UserCheck className="text-green-600" size={25} />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Inactive on Page</p>
              <h3 className="mt-2 text-2xl font-bold text-red-600">
                {staff.filter((item) => !item.isActive).length}
              </h3>
            </div>
            <UserX className="text-red-600" size={25} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search staff by name or email..."
            className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>

        <button
          onClick={fetchStaff}
          className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Staff Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">Staff Members</h2>
          <p className="mt-1 text-xs text-gray-500">
            {pagination.total || 0} staff members found
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
            <RefreshCw size={20} className="animate-spin" />
            Loading staff...
          </div>
        ) : staff.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <Users size={38} className="text-gray-300" />
            <h3 className="mt-3 font-semibold text-gray-800">
              No staff members found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Add your first staff member to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase text-gray-500">
                  <th className="px-5 py-4 font-medium">Staff Member</th>
                  <th className="px-5 py-4 font-medium">Role</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium">Joined</th>
                  <th className="px-5 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody>
                {staff.map((member) => (
                  <tr
                    key={member.id}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 font-semibold text-blue-700">
                          {member.name?.charAt(0)?.toUpperCase() || "S"}
                        </div>

                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900">
                            {member.name}
                          </p>

                          <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                            <Mail size={12} />
                            {member.email}
                          </p>

                          {member.phone && (
                            <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                              <Phone size={12} />
                              {member.phone}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-700">
                        <ShieldCheck size={13} />
                        {member.role}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge active={member.isActive} />
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {member.createdAt
                        ? new Date(member.createdAt).toLocaleDateString("en-IN")
                        : "—"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(member)}
                          title="Edit staff"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleStatusChange(member)}
                          title={member.isActive ? "Deactivate" : "Activate"}
                          className={`rounded-lg border p-2 ${
                            member.isActive
                              ? "border-red-100 text-red-600 hover:bg-red-50"
                              : "border-green-100 text-green-600 hover:bg-green-50"
                          }`}
                        >
                          {member.isActive ? (
                            <UserX size={16} />
                          ) : (
                            <UserCheck size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && staff.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-5 py-4">
            <p className="text-sm text-gray-500">
              Page {page} of {totalPages} · {pagination.total || 0} records
            </p>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((prev) => prev - 1)}
                className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((prev) => prev + 1)}
                className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <StaffModal
        open={modalOpen}
        onClose={() => {
          if (!saving) {
            setModalOpen(false);
            setSelectedStaff(null);
          }
        }}
        onSubmit={handleSubmit}
        saving={saving}
        staff={selectedStaff}
      />

      <CredentialsModal
        credentials={credentials}
        onClose={() => setCredentials(null)}
      />
    </div>
  );
}
