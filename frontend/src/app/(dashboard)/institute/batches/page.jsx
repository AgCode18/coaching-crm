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
  "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function StatusBadge({ active }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"
      }`}
    >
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
        : initialForm,
    );
  }, [open, batch]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {batch ? "Edit Batch" : "Create New Batch"}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Manage batch schedule and course details.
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
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Select Course *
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
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Batch Name *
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
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Start Date *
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
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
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
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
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
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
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
            <label className="mb-2 block text-sm font-medium text-gray-700">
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
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      selected
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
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
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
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
        Array.isArray(data) ? data : data?.courses || data?.items || [],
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
        Array.isArray(data) ? data : data?.batches || data?.items || [],
      );

      setPagination(
        response?.pagination ||
          data?.pagination || {
            total: 0,
            totalPages: 1,
            limit: 10,
          },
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
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${batch.name}?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await instituteBatchService.updateBatchStatus(batch.id, nextStatus);

      setSuccess(
        `Batch ${nextStatus ? "activated" : "deactivated"} successfully.`,
      );

      await fetchBatches();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update batch status.");
    }
  };

  const totalPages = Math.max(1, pagination.totalPages || 1);

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Batch Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Create batches, manage schedules and assign courses.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Batch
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

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total Batches</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-900">
            {pagination.total ?? batches.length}
          </h3>
          <CalendarDays className="mt-3 text-blue-600" size={22} />
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Active on Page</p>
          <h3 className="mt-2 text-2xl font-bold text-green-600">
            {batches.filter((batch) => batch.isActive).length}
          </h3>
          <BookOpen className="mt-3 text-green-600" size={22} />
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Students in Listed Batches</p>
          <h3 className="mt-2 text-2xl font-bold text-purple-600">
            {batches.reduce(
              (sum, batch) =>
                sum + (batch._count?.students ?? batch.students?.length ?? 0),
              0,
            )}
          </h3>
          <Users className="mt-3 text-purple-600" size={22} />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 lg:flex-row">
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
            placeholder="Search batch..."
            className={`${inputClass} pl-10`}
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
          className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Batch Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">All Batches</h2>
          <p className="mt-1 text-xs text-gray-500">
            {pagination.total || 0} batches found
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
            <RefreshCw size={20} className="animate-spin" />
            Loading batches...
          </div>
        ) : batches.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <CalendarDays size={40} className="text-gray-300" />
            <h3 className="mt-3 font-semibold text-gray-800">
              No batches found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Create your first batch to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase text-gray-500">
                  <th className="px-5 py-4 font-medium">Batch</th>
                  <th className="px-5 py-4 font-medium">Course</th>
                  <th className="px-5 py-4 font-medium">Schedule</th>
                  <th className="px-5 py-4 font-medium">Students</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody>
                {batches.map((batch) => (
                  <tr
                    key={batch.id}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">
                        {batch.name}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {batch.startTime || "—"}
                        {batch.endTime ? ` - ${batch.endTime}` : ""}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {batch.course?.name || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-gray-700">
                        {formatDate(batch.startDate)}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        to {formatDate(batch.endDate)}
                      </p>
                      {Array.isArray(batch.days) && batch.days.length > 0 && (
                        <p className="mt-1 text-xs text-gray-500">
                          {batch.days.join(", ")}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      <span className="flex items-center gap-1.5">
                        <Users size={15} className="text-gray-400" />
                        {batch._count?.students ?? batch.students?.length ?? 0}
                        {batch.maxStudents ? ` / ${batch.maxStudents}` : ""}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge active={batch.isActive} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/institute/batches/${batch.id}`}
                          title="View batch"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Eye size={16} />
                        </Link>

                        <button
                          onClick={() => openEditModal(batch)}
                          title="Edit batch"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleStatusChange(batch)}
                          title={
                            batch.isActive
                              ? "Deactivate batch"
                              : "Activate batch"
                          }
                          className={`rounded-lg border p-2 ${
                            batch.isActive
                              ? "border-red-100 text-red-600 hover:bg-red-50"
                              : "border-green-100 text-green-600 hover:bg-green-50"
                          }`}
                        >
                          <Power size={16} />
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
