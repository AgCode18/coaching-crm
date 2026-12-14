"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Users,
  X,
  Loader2,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";

import {
  getInstitutes,
  createInstitute,
  updateInstitute,
  updateInstituteStatus,
} from "@/services/superAdminInstituteService";

import InstituteStatusBadge from "@/components/institutes/InstituteStatusBadge";
import InstituteFormModal from "@/components/institutes/InstituteFormModal";

const PAGE_LIMIT = 10;

const extractPayload = (response) => {
  if (response?.data !== undefined) return response.data;
  return response || {};
};

const extractInstitutes = (response) => {
  const payload = extractPayload(response);

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.institutes)) return payload.institutes;
  if (Array.isArray(payload.data)) return payload.data;

  return [];
};

const extractPagination = (response, currentPage) => {
  const payload = extractPayload(response);
  const pagination = payload.pagination || payload.meta || {};

  return {
    page: Number(pagination.page || currentPage),
    totalPages: Number(pagination.totalPages || 1),
    total: Number(
      pagination.total ?? pagination.totalRecords ?? pagination.totalCount ?? 0,
    ),
  };
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function ActionMenu({ institute, onEdit, onStatusChange, onClose }) {
  const [open, setOpen] = useState(false);

  const nextStatus = institute.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        aria-label="Institute actions"
      >
        <MoreHorizontal size={19} />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close actions"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-20 cursor-default"
          />

          <div className="absolute right-0 top-full z-30 mt-1 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
            <Link
              href={`/super-admin/institutes/${institute.id}`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
            >
              <Eye size={16} />
              View Details
            </Link>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onEdit(institute);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
            >
              <Pencil size={16} />
              Edit Institute
            </button>

            <div className="my-1 border-t border-slate-100" />

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onStatusChange(institute, nextStatus);
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${
                nextStatus === "ACTIVE"
                  ? "text-emerald-600 hover:bg-emerald-50"
                  : "text-amber-600 hover:bg-amber-50"
              }`}
            >
              {nextStatus === "ACTIVE" ? "Activate" : "Deactivate"}
            </button>

            {institute.status !== "SUSPENDED" && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onStatusChange(institute, "SUSPENDED");
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-red-600 hover:bg-red-50"
              >
                Suspend Institute
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function TemporaryPasswordModal({ credentials, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!credentials) return null;

  const copyCredentials = async () => {
    const text = [
      `Institute: ${credentials.institute?.name || ""}`,
      `Owner: ${credentials.owner?.name || ""}`,
      `Email: ${credentials.owner?.email || ""}`,
      `Temporary Password: ${credentials.temporaryPassword || ""}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Credentials copied.");
    } catch {
      toast.error("Unable to copy credentials.");
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <Check size={28} />
        </div>

        <h2 className="mt-4 text-center text-xl font-bold text-slate-900">
          Institute Created Successfully
        </h2>

        <p className="mt-2 text-center text-sm text-slate-500">
          Save the temporary owner credentials securely. The owner should change
          the password after their first login.
        </p>

        <div className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div>
            <p className="text-xs text-slate-500">Institute</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {credentials.institute?.name || "—"}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Owner Name</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {credentials.owner?.name || "—"}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Owner Email</p>
            <p className="mt-1 break-all text-sm font-semibold text-slate-800">
              {credentials.owner?.email || "—"}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Temporary Password</p>
            <p className="mt-1 break-all font-mono text-sm font-bold text-indigo-700">
              {credentials.temporaryPassword || "Not returned by server"}
            </p>
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={copyCredentials}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            {copied ? <Check size={17} /> : <Copy size={17} />}
            {copied ? "Copied" : "Copy Credentials"}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmStatusModal({ item, status, onClose, onConfirm, submitting }) {
  if (!item) return null;

  const isSuspending = status === "SUSPENDED";

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertCircle size={23} />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </div>

        <h3 className="mt-4 text-lg font-bold text-slate-900">
          {isSuspending
            ? "Suspend Institute?"
            : `${status === "ACTIVE" ? "Activate" : "Deactivate"} Institute?`}
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          Are you sure you want to change the status of{" "}
          <strong className="text-slate-700">{item.name}</strong> to{" "}
          <strong className="text-slate-700">{status}</strong>?
          {isSuspending &&
            " This may prevent the institute from accessing its platform."}
        </p>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}

export default function InstitutesPage() {
  const [institutes, setInstitutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingInstitute, setEditingInstitute] = useState(null);

  const [credentials, setCredentials] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);

  const fetchInstitutes = useCallback(
    async (showRefresh = false) => {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const response = await getInstitutes({
          page,
          limit: PAGE_LIMIT,
          search: search.trim() || undefined,
          status: statusFilter || undefined,
        });

        const rows = extractInstitutes(response);
        const pageInfo = extractPagination(response, page);

        setInstitutes(rows);
        setPagination(pageInfo);
      } catch (error) {
        console.error("Institute list error:", error);
        toast.error(
          error.response?.data?.message || "Unable to fetch institutes.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, search, statusFilter],
  );

  useEffect(() => {
    fetchInstitutes();
  }, [fetchInstitutes]);

  const handleCreate = async (payload) => {
    setSubmitting(true);

    try {
      const response = await createInstitute(payload);
      const result = extractPayload(response);

      toast.success("Institute created successfully.");
      setModalOpen(false);
      setEditingInstitute(null);

      const createdCredentials = {
        institute: result.institute,
        owner: result.owner,
        temporaryPassword: result.temporaryPassword,
      };

      if (createdCredentials.temporaryPassword) {
        setCredentials(createdCredentials);
      }

      setPage(1);

      if (page === 1) {
        await fetchInstitutes(true);
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to create institute.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (payload) => {
    if (!editingInstitute) return;

    setSubmitting(true);

    try {
      await updateInstitute(editingInstitute.id, payload);

      toast.success("Institute updated successfully.");
      setModalOpen(false);
      setEditingInstitute(null);
      await fetchInstitutes(true);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to update institute.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (payload) => {
    if (editingInstitute) {
      handleUpdate(payload);
    } else {
      handleCreate(payload);
    }
  };

  const handleStatusUpdate = async () => {
    if (!statusTarget) return;

    setSubmitting(true);

    try {
      await updateInstituteStatus(
        statusTarget.institute.id,
        statusTarget.status,
      );

      toast.success(`Institute status changed to ${statusTarget.status}.`);

      setStatusTarget(null);
      await fetchInstitutes(true);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to update institute status.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredInstitutes = institutes.filter((institute) => {
    if (!typeFilter) return true;
    return institute.instituteType === typeFilter;
  });

  const openEditModal = (institute) => {
    setEditingInstitute(institute);
    setModalOpen(true);
  };

  const openCreateModal = () => {
    setEditingInstitute(null);
    setModalOpen(true);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setModalOpen(false);
    setEditingInstitute(null);
  };

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Building2 size={23} className="text-indigo-600" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Institutes
            </h1>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Manage all coaching institutes registered on your platform.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700"
        >
          <Plus size={18} />
          Add Institute
        </button>
      </div>

      {/* SUMMARY */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Institutes</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {pagination.total}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Current Page</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {pagination.page} / {pagination.totalPages}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Showing Results</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {institutes.length}
          </p>
        </div>
      </div>

      {/* FILTERS */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search institute name, code, email or city..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="">All Types</option>
            <option value="COACHING">Coaching</option>
            <option value="TUITION">Tuition</option>
            <option value="COMPUTER_INSTITUTE">Computer Institute</option>
            <option value="OTHER">Other</option>
          </select>

          <button
            type="button"
            onClick={() => fetchInstitutes(true)}
            disabled={refreshing}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* TABLE */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              All Institutes
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Institute records and account status
            </p>
          </div>

          <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600">
            {pagination.total} Records
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 size={28} className="animate-spin text-indigo-600" />
          </div>
        ) : filteredInstitutes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    "Institute",
                    "Contact",
                    "Type",
                    "Users",
                    "Status",
                    "Created",
                    "Action",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-slate-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredInstitutes.map((institute) => (
                  <tr
                    key={institute.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                          <Building2 size={19} />
                        </div>

                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate text-sm font-semibold text-slate-800">
                            {institute.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {institute.instituteCode || "—"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-xs text-slate-700">
                        {institute.email || "—"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {institute.phone || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs font-medium text-slate-600">
                        {String(institute.instituteType || "OTHER").replaceAll(
                          "_",
                          " ",
                        )}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <Users size={14} className="text-slate-400" />
                        {institute._count?.users ?? 0}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <InstituteStatusBadge status={institute.status} />
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-500">
                      {formatDate(institute.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/super-admin/institutes/${institute.id}`}
                          title="View institute"
                          className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Eye size={17} />
                        </Link>

                        <button
                          type="button"
                          title="Edit institute"
                          onClick={() => openEditModal(institute)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil size={16} />
                        </button>

                        <ActionMenu
                          institute={institute}
                          onEdit={openEditModal}
                          onStatusChange={(item, status) =>
                            setStatusTarget({ institute: item, status })
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Building2 size={26} />
            </div>

            <h3 className="mt-4 text-sm font-bold text-slate-800">
              No institutes found
            </h3>

            <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
              No institutes match your current filters. Try changing your search
              or create a new institute.
            </p>

            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus size={15} />
              Add Institute
            </button>
          </div>
        )}

        {/* PAGINATION */}
        {!loading && (
          <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500">
              Page {pagination.page} of {pagination.totalPages}
              {" · "}
              {pagination.total} total institutes
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((previous) => previous - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={15} />
                Previous
              </button>

              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((previous) => previous + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CREATE / EDIT MODAL */}
      <InstituteFormModal
        open={modalOpen}
        onClose={closeFormModal}
        onSubmit={handleFormSubmit}
        institute={editingInstitute}
        submitting={submitting}
      />

      {/* TEMPORARY OWNER CREDENTIALS */}
      <TemporaryPasswordModal
        credentials={credentials}
        onClose={() => setCredentials(null)}
      />

      {/* STATUS CONFIRMATION */}
      <ConfirmStatusModal
        item={statusTarget?.institute}
        status={statusTarget?.status}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleStatusUpdate}
        submitting={submitting}
      />
    </div>
  );
}
