"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  CheckCircle2,
  XCircle,
  Users,
  CalendarDays,
  IndianRupee,
  Layers3,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  CreditCard,
} from "lucide-react";

import {
  getPlans,
  createPlan,
  updatePlan,
  updatePlanStatus,
} from "@/services/superAdminPlanService";

import PlanFormModal from "@/components/plans/PlanFormModal";
import PlanStatusBadge from "@/components/plans/PlanStatusBadge";

const LIMIT = 10;

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
};

export default function SuperAdminPlansPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPlans, setTotalPlans] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const fetchPlans = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getPlans({
        page,
        limit: LIMIT,
        search: search.trim(),
      });

      const data = response?.data?.plans ? response.data : response;

      const planList = Array.isArray(data)
        ? data
        : data?.plans || data?.data?.plans || [];

      setPlans(planList);

      const pagination = data?.pagination || data?.data?.pagination || {};

      setTotalPages(Math.max(1, Number(pagination.totalPages || 1)));

      setTotalPlans(
        Number(
          pagination.total ??
            pagination.totalRecords ??
            data?.total ??
            planList.length,
        ),
      );
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to load subscription plans.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const filteredPlans = useMemo(() => {
    if (statusFilter === "ALL") return plans;

    return plans.filter((plan) =>
      statusFilter === "ACTIVE" ? plan.isActive : !plan.isActive,
    );
  }, [plans, statusFilter]);

  const activeCount = plans.filter((plan) => plan.isActive).length;
  const inactiveCount = plans.filter((plan) => !plan.isActive).length;

  const openCreateModal = () => {
    setSelectedPlan(null);
    setModalOpen(true);
  };

  const openEditModal = (plan) => {
    setSelectedPlan(plan);
    setModalOpen(true);
  };

  const handleSubmit = async (payload) => {
    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      if (selectedPlan) {
        await updatePlan(selectedPlan.id, payload);
        setSuccess("Subscription plan updated successfully.");
      } else {
        await createPlan(payload);
        setSuccess("Subscription plan created successfully.");
        setPage(1);
      }

      setModalOpen(false);
      setSelectedPlan(null);

      await fetchPlans();
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to save subscription plan.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (plan) => {
    const nextStatus = !plan.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } the "${plan.name}" plan?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await updatePlanStatus(plan.id, nextStatus);

      setSuccess(
        `${plan.name} has been ${
          nextStatus ? "activated" : "deactivated"
        } successfully.`,
      );

      await fetchPlans();
    } catch (err) {
      setError(err?.response?.data?.message || "Unable to update plan status.");
    }
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Subscription Plans
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create and manage subscription plans offered to institutes.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchPlans}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={18} />
            Create Plan
          </button>
        </div>
      </div>

      {/* Alerts */}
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

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Plans</p>
              <h3 className="mt-2 text-2xl font-bold text-gray-900">
                {totalPlans}
              </h3>
            </div>
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <Layers3 size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Active Plans</p>
              <h3 className="mt-2 text-2xl font-bold text-green-600">
                {activeCount}
              </h3>
            </div>
            <div className="rounded-xl bg-green-50 p-3 text-green-600">
              <CheckCircle2 size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Inactive Plans</p>
              <h3 className="mt-2 text-2xl font-bold text-gray-600">
                {inactiveCount}
              </h3>
            </div>
            <div className="rounded-xl bg-gray-100 p-3 text-gray-600">
              <XCircle size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Plans on Current Page</p>
              <h3 className="mt-2 text-2xl font-bold text-gray-900">
                {plans.length}
              </h3>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <CreditCard size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Search plans by name or slug..."
            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-indigo-500"
        >
          <option value="ALL">All Plans</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {/* Plans Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">
            All Subscription Plans
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Manage pricing, duration, student limits and availability.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={30} className="animate-spin text-indigo-600" />
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Layers3 size={38} className="mx-auto text-gray-300" />
            <h3 className="mt-3 font-semibold text-gray-800">No plans found</h3>
            <p className="mt-1 text-sm text-gray-500">
              Create a subscription plan or change your filters.
            </p>
            <button
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus size={16} />
              Create Plan
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Plan</th>
                  <th className="px-5 py-3 font-semibold">Price</th>
                  <th className="px-5 py-3 font-semibold">Duration</th>
                  <th className="px-5 py-3 font-semibold">Max Students</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredPlans.map((plan) => (
                  <tr key={plan.id} className="transition hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-gray-900">
                        {plan.name}
                      </div>
                      <div className="mt-1 text-xs text-gray-500">
                        {plan.slug}
                      </div>
                      {plan.description && (
                        <p className="mt-1 max-w-xs truncate text-xs text-gray-400">
                          {plan.description}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span className="font-semibold text-gray-900">
                        {formatCurrency(plan.price)}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays size={15} className="text-gray-400" />
                        {plan.durationDays} days
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      <span className="inline-flex items-center gap-2">
                        <Users size={15} className="text-gray-400" />
                        {Number(plan.maxStudents).toLocaleString("en-IN")}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <PlanStatusBadge isActive={plan.isActive} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(plan)}
                          title="Edit plan"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleStatusChange(plan)}
                          title={
                            plan.isActive ? "Deactivate plan" : "Activate plan"
                          }
                          className={`rounded-lg border p-2 ${
                            plan.isActive
                              ? "border-red-200 text-red-600 hover:bg-red-50"
                              : "border-green-200 text-green-600 hover:bg-green-50"
                          }`}
                        >
                          {plan.isActive ? (
                            <XCircle size={16} />
                          ) : (
                            <CheckCircle2 size={16} />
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
        {!loading && totalPages > 1 && (
          <div className="flex flex-col justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-gray-500">
              Page {page} of {totalPages}
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((previous) => Math.max(1, previous - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                onClick={() =>
                  setPage((previous) => Math.min(totalPages, previous + 1))
                }
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <PlanFormModal
        open={modalOpen}
        onClose={() => {
          if (submitting) return;
          setModalOpen(false);
          setSelectedPlan(null);
        }}
        onSubmit={handleSubmit}
        plan={selectedPlan}
        submitting={submitting}
      />
    </div>
  );
}
