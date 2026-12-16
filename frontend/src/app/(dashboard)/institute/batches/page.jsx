"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Eye,
  Power,
  X,
  CalendarDays,
  Clock,
  Users,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Layers,
} from "lucide-react";

import instituteBatchService from "@/services/instituteBatchService";
import instituteCourseService from "@/services/instituteCourseService";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const initialForm = {
  courseId: "",
  name: "",
  startDate: "",
  endDate: "",
  startTime: "",
  endTime: "",
  days: [],
  maxStudents: "",
  description: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100";

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${active
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-100 text-slate-500"
        }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"
          }`}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function KpiCard({ title, value, sub, icon: Icon, border, gradient, loading }) {
  return (
    <div className={`rounded-2xl border ${border} bg-white p-5 shadow-sm`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500">{title}</p>

          {loading ? (
            <div className="mt-2 h-8 w-16 animate-pulse rounded-lg bg-slate-200/70" />
          ) : (
            <p className="mt-1.5 text-[28px] font-extrabold tracking-tight text-slate-900">
              {value}
            </p>
          )}

          {sub && (
            <p className="mt-1 text-xs font-medium text-slate-400">{sub}</p>
          )}
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-md`}
        >
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function BatchModal({ open, onClose, onSubmit, saving, batch, courses }) {
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    if (!open) return;

    setForm(
      batch
        ? {
          courseId: batch.courseId || "",
          name: batch.name || "",
          startDate: batch.startDate
            ? new Date(batch.startDate).toISOString().slice(0, 10)
            : "",
          endDate: batch.endDate
            ? new Date(batch.endDate).toISOString().slice(0, 10)
            : "",
          startTime: batch.startTime || "",
          endTime: batch.endTime || "",
          days: Array.isArray(batch.days) ? batch.days : [],
          maxStudents: batch.maxStudents ?? "",
          description: batch.description || "",
        }
        : initialForm
    );
  }, [open, batch]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const toggleDay = (day) => {
    setForm((prev) => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter((item) => item !== day)
        : [...prev.days, day],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      maxStudents: form.maxStudents === "" ? null : Number(form.maxStudents),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200/70 bg-white shadow-2xl shadow-slate-300/40">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-slate-100 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#3b82f6] text-white shadow-md shadow-indigo-200">
              <Layers size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {batch ? "Edit Batch" : "Create New Batch"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Manage batch schedule and course details.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-600">
              Select Course <span className="text-rose-500">*</span>
            </label>
            <select
              name="courseId"
              value={form.courseId}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="">Choose course</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-600">
              Batch Name <span className="text-rose-500">*</span>
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              minLength={2}
              maxLength={100}
              placeholder="e.g. MERN Morning Batch"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">
                Start Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                name="startDate"
                value={form.startDate}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">
                End Date
              </label>
              <input
                type="date"
                name="endDate"
                value={form.endDate}
                onChange={handleChange}
                min={form.startDate || undefined}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">
                Start Time
              </label>
              <input
                type="time"
                name="startTime"
                value={form.startTime}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">
                End Time
              </label>
              <input
                type="time"
                name="endTime"
                value={form.endTime}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-slate-600">
              Weekly Schedule
            </label>

            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => {
                const selected = form.days.includes(day);

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${selected
                        ? "border-transparent bg-gradient-to-r from-[#6366f1] to-[#3b82f6] text-white shadow-sm shadow-indigo-200"
                        : "border-slate-200 bg-white text-slate-500 hover:border-indigo-300 hover:text-indigo-600"
                      }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-600">
              Maximum Students
            </label>
            <input
              type="number"
              name="maxStudents"
              value={form.maxStudents}
              onChange={handleChange}
              min="1"
              placeholder="e.g. 30"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-600">
              Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              placeholder="Batch description..."
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#6366f1] via-[#5b5bf6] to-[#3b82f6] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-200 transition hover:opacity-95 disabled:opacity-60"
            >
              {saving && <RefreshCw size={15} className="animate-spin" />}
              {saving ? "Saving..." : batch ? "Update Batch" : "Create Batch"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function InstituteBatchesPage() {
  const [batches, setBatches] = useState([]);
  const [courses, setCourses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [courseId, setCourseId] = useState("");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
    limit: 10,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchCourses = useCallback(async () => {
    try {
      const response = await instituteCourseService.getCourses({
        limit: 100,
        isActive: "true",
      });

      const data = response?.data ?? response;

      setCourses(
        Array.isArray(data) ? data : data?.courses || data?.items || []
      );
    } catch {
      setCourses([]);
    }
  }, []);

  const fetchBatches = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await instituteBatchService.getBatches({
        page,
        limit: 10,
        search,
        isActive: status,
        courseId,
      });

      const data = response?.data ?? response;

      setBatches(
        Array.isArray(data) ? data : data?.batches || data?.items || []
      );

      setPagination(
        response?.pagination ||
        data?.pagination || {
          total: 0,
          totalPages: 1,
          limit: 10,
        }
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load batches.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, courseId]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  const openCreateModal = () => {
    setSelectedBatch(null);
    setModalOpen(true);
    setError("");
  };

  const openEditModal = (batch) => {
    setSelectedBatch(batch);
    setModalOpen(true);
    setError("");
  };

  const handleSubmit = async (form) => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (selectedBatch) {
        await instituteBatchService.updateBatch(selectedBatch.id, form);
        setSuccess("Batch updated successfully.");
      } else {
        await instituteBatchService.createBatch(form);
        setSuccess("Batch created successfully.");
      }

      setModalOpen(false);
      setSelectedBatch(null);

      await fetchBatches();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save batch.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (batch) => {
    const nextStatus = !batch.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${nextStatus ? "activate" : "deactivate"
      } ${batch.name}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await instituteBatchService.updateBatchStatus(batch.id, nextStatus);

      setSuccess(
        `Batch ${nextStatus ? "activated" : "deactivated"} successfully.`
      );

      await fetchBatches();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update batch status."
      );
    }
  };

  const totalPages = Math.max(1, pagination.totalPages || 1);
  const activeOnPage = batches.filter((b) => b.isActive).length;
  const studentsListed = batches.reduce(
    (sum, batch) =>
      sum + (batch._count?.students ?? batch.students?.length ?? 0),
    0
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight text-slate-900 sm:text-[26px]">
            Batch Management
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Create batches, manage schedules and assign courses.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#6366f1] via-[#5b5bf6] to-[#3b82f6] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-200 transition hover:opacity-95"
        >
          <Plus size={15} strokeWidth={2.5} />
          Add Batch
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      {/* KPI Cards - Flux colored borders */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          title="Total Batches"
          value={pagination.total ?? batches.length}
          sub={`${activeOnPage} active on this page`}
          icon={CalendarDays}
          border="border-blue-200/80"
          gradient="from-[#3b82f6] to-[#4f46e5]"
          loading={loading}
        />

        <KpiCard
          title="Active Batches"
          value={activeOnPage}
          sub="Currently running"
          icon={BookOpen}
          border="border-teal-200/80"
          gradient="from-[#0d9488] to-[#14b8a6]"
          loading={loading}
        />

        <KpiCard
          title="Students Enrolled"
          value={studentsListed}
          sub="In listed batches"
          icon={Users}
          border="border-purple-200/80"
          gradient="from-[#9333ea] to-[#c026d3]"
          loading={loading}
        />
      </div>

      {/* Filters Card */}
      <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search batches..."
              className={`${inputClass} pl-9`}
            />
          </div>

          <select
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setPage(1);
            }}
            className={`${inputClass} lg:w-52`}
          >
            <option value="">All Courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={`${inputClass} lg:w-40`}
          >
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>

          <button
            onClick={fetchBatches}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {/* Batches Table Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-[15px] font-extrabold text-slate-900">
              All Batches
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {pagination.total || 0} batches found
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-slate-500">
            <RefreshCw size={22} className="animate-spin text-[#4f46e5]" />
            <p className="text-xs font-semibold">Loading batches...</p>
          </div>
        ) : batches.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <CalendarDays size={26} />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-800">
              No batches found
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Create your first batch to get started.
            </p>
            <button
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#6366f1] to-[#3b82f6] px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200"
            >
              <Plus size={14} />
              Add Batch
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-[#f8f9fe] text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Batch</th>
                  <th className="px-5 py-3.5 font-bold">Course</th>
                  <th className="px-5 py-3.5 font-bold">Schedule</th>
                  <th className="px-5 py-3.5 font-bold">Students</th>
                  <th className="px-5 py-3.5 font-bold">Status</th>
                  <th className="px-5 py-3.5 text-right font-bold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {batches.map((batch) => (
                  <tr
                    key={batch.id}
                    className="transition hover:bg-indigo-50/30"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6366f1] to-[#8b5cf6] text-white shadow-sm">
                          <Layers size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-bold text-slate-900">
                            {batch.name}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                            <Clock size={11} />
                            {batch.startTime || "—"}
                            {batch.endTime ? ` - ${batch.endTime}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                        <BookOpen size={12} />
                        {batch.course?.name || "—"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-[12px] font-semibold text-slate-700">
                        {formatDate(batch.startDate)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        to {formatDate(batch.endDate)}
                      </p>
                      {Array.isArray(batch.days) && batch.days.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {batch.days.slice(0, 4).map((day) => (
                            <span
                              key={day}
                              className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500"
                            >
                              {day.slice(0, 3)}
                            </span>
                          ))}
                          {batch.days.length > 4 && (
                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                              +{batch.days.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-700">
                        <Users size={14} className="text-slate-400" />
                        {batch._count?.students ?? batch.students?.length ?? 0}
                        {batch.maxStudents ? (
                          <span className="font-medium text-slate-400">
                            / {batch.maxStudents}
                          </span>
                        ) : null}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge active={batch.isActive} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/institute/batches/${batch.id}`}
                          title="View batch"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Eye size={15} />
                        </Link>

                        <button
                          onClick={() => openEditModal(batch)}
                          title="Edit batch"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          onClick={() => handleStatusChange(batch)}
                          title={
                            batch.isActive
                              ? "Deactivate batch"
                              : "Activate batch"
                          }
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border bg-white transition ${batch.isActive
                              ? "border-rose-200 text-rose-500 hover:bg-rose-50"
                              : "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                            }`}
                        >
                          <Power size={15} />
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
        {!loading && batches.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-[#f8f9fe]/60 px-5 py-4">
            <p className="text-xs font-medium text-slate-500">
              Page{" "}
              <strong className="font-bold text-slate-800">{page}</strong> of{" "}
              <strong className="font-bold text-slate-800">{totalPages}</strong>{" "}
              · {pagination.total || 0} records
            </p>

            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage((prev) => prev - 1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>

              <span className="rounded-xl bg-[#f1efff] px-3 py-1.5 text-xs font-bold text-[#4f46e5]">
                {page}
              </span>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((prev) => prev + 1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Batch Modal */}
      <BatchModal
        open={modalOpen}
        onClose={() => {
          if (!saving) {
            setModalOpen(false);
            setSelectedBatch(null);
          }
        }}
        onSubmit={handleSubmit}
        saving={saving}
        batch={selectedBatch}
        courses={courses}
      />
    </div>
  );
}