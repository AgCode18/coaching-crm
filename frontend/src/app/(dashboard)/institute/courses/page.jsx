"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Eye,
  Power,
  X,
  GraduationCap,
  IndianRupee,
  Clock,
  Users,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Layers,
  Sparkles,
} from "lucide-react";

import instituteCourseService from "@/services/instituteCourseService";

const initialForm = {
  name: "",
  description: "",
  duration: "",
  fees: "",
  isActive: true,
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

function CourseModal({ open, onClose, onSubmit, saving, course }) {
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    if (!open) return;

    setForm(
      course
        ? {
          name: course.name || "",
          description: course.description || "",
          duration: course.duration ?? "",
          fees: course.fees ?? "",
          isActive: course.isActive ?? true,
        }
        : initialForm
    );
  }, [course, open]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      duration: form.duration === "" ? null : Number(form.duration),
      fees: Number(form.fees),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200/70 bg-white shadow-2xl shadow-slate-300/40">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-slate-100 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#3b82f6] text-white shadow-md shadow-indigo-200">
              <BookOpen size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {course ? "Edit Course" : "Add New Course"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Enter course details and pricing information.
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
              Course Name <span className="text-rose-500">*</span>
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              minLength={2}
              maxLength={100}
              placeholder="e.g. Full Stack Web Development"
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
              rows={4}
              placeholder="Describe the course..."
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">
                Duration (Days)
              </label>
              <input
                type="number"
                name="duration"
                value={form.duration}
                onChange={handleChange}
                min="1"
                placeholder="e.g. 90"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-600">
                Course Fees (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                name="fees"
                value={form.fees}
                onChange={handleChange}
                min="0"
                step="0.01"
                required
                placeholder="e.g. 15000"
                className={inputClass}
              />
            </div>
          </div>

          {course && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                name="isActive"
                checked={form.isActive}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    isActive: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 accent-indigo-600"
              />
              Course is active
            </label>
          )}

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
              {saving
                ? "Saving..."
                : course
                  ? "Update Course"
                  : "Create Course"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

export default function InstituteCoursesPage() {
  const [courses, setCourses] = useState([]);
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
  const [selectedCourse, setSelectedCourse] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await instituteCourseService.getCourses({
        page,
        limit: 10,
        search,
        isActive: status,
      });

      const data = response?.data ?? response;

      setCourses(
        Array.isArray(data) ? data : data?.courses || data?.items || []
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
      setError(err.response?.data?.message || "Failed to load courses.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const openCreateModal = () => {
    setSelectedCourse(null);
    setModalOpen(true);
    setError("");
  };

  const openEditModal = (course) => {
    setSelectedCourse(course);
    setModalOpen(true);
    setError("");
  };

  const handleSubmit = async (form) => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (selectedCourse) {
        await instituteCourseService.updateCourse(selectedCourse.id, form);
        setSuccess("Course updated successfully.");
      } else {
        await instituteCourseService.createCourse(form);
        setSuccess("Course created successfully.");
      }

      setModalOpen(false);
      setSelectedCourse(null);

      await fetchCourses();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save course.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (course) => {
    const nextStatus = !course.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${nextStatus ? "activate" : "deactivate"
      } ${course.name}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await instituteCourseService.updateCourseStatus(course.id, nextStatus);

      setSuccess(
        `Course ${nextStatus ? "activated" : "deactivated"} successfully.`
      );

      await fetchCourses();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update course status."
      );
    }
  };

  const totalPages = Math.max(1, pagination.totalPages || 1);
  const activeOnPage = courses.filter((item) => item.isActive).length;
  const batchesOnPage = courses.reduce(
    (sum, item) => sum + (item._count?.batches || 0),
    0
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700">
            <Sparkles size={12} />
            Course Catalog
          </div>
          <h1 className="mt-2 text-[22px] font-extrabold tracking-tight text-slate-900 sm:text-[26px]">
            Course Management
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Create and manage courses offered by your institute.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#6366f1] via-[#5b5bf6] to-[#3b82f6] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-200 transition hover:opacity-95"
        >
          <Plus size={15} strokeWidth={2.5} />
          Add Course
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
          title="Total Courses"
          value={pagination.total ?? courses.length}
          sub={`${activeOnPage} active on this page`}
          icon={BookOpen}
          border="border-blue-200/80"
          gradient="from-[#3b82f6] to-[#4f46e5]"
          loading={loading}
        />

        <KpiCard
          title="Active Courses"
          value={activeOnPage}
          sub="Currently offered"
          icon={GraduationCap}
          border="border-teal-200/80"
          gradient="from-[#0d9488] to-[#14b8a6]"
          loading={loading}
        />

        <KpiCard
          title="Batches Linked"
          value={batchesOnPage}
          sub="Across listed courses"
          icon={Users}
          border="border-purple-200/80"
          gradient="from-[#9333ea] to-[#c026d3]"
          loading={loading}
        />
      </div>

      {/* Filters Card */}
      <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row">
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
              placeholder="Search course by name..."
              className={`${inputClass} pl-9`}
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={`${inputClass} sm:w-44`}
          >
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>

          <button
            onClick={fetchCourses}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {/* Courses Table Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-[15px] font-extrabold text-slate-900">
              All Courses
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {pagination.total || 0} courses found
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-slate-500">
            <RefreshCw size={22} className="animate-spin text-[#4f46e5]" />
            <p className="text-xs font-semibold">Loading courses...</p>
          </div>
        ) : courses.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <BookOpen size={26} />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-800">
              No courses found
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Add your first course to get started.
            </p>
            <button
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#6366f1] to-[#3b82f6] px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-200"
            >
              <Plus size={14} />
              Add Course
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#f8f9fe] text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Course</th>
                  <th className="px-5 py-3.5 font-bold">Duration</th>
                  <th className="px-5 py-3.5 font-bold">Fees</th>
                  <th className="px-5 py-3.5 font-bold">Batches</th>
                  <th className="px-5 py-3.5 font-bold">Status</th>
                  <th className="px-5 py-3.5 text-right font-bold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {courses.map((course) => (
                  <tr
                    key={course.id}
                    className="transition hover:bg-indigo-50/30"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6366f1] to-[#8b5cf6] text-white shadow-sm">
                          <BookOpen size={17} />
                        </div>
                        <div className="max-w-xs min-w-0">
                          <p className="truncate text-[13px] font-bold text-slate-900">
                            {course.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-400">
                            {course.description || "No description"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                        <Clock size={12} className="text-slate-400" />
                        {course.duration ? `${course.duration} days` : "—"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                        <IndianRupee size={11} />
                        {formatCurrency(course.fees)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-700">
                        <Layers size={14} className="text-slate-400" />
                        {course._count?.batches ?? course.batches?.length ?? 0}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge active={course.isActive} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/institute/courses/${course.id}`}
                          title="View course"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Eye size={15} />
                        </Link>

                        <button
                          onClick={() => openEditModal(course)}
                          title="Edit course"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          onClick={() => handleStatusChange(course)}
                          title={
                            course.isActive
                              ? "Deactivate course"
                              : "Activate course"
                          }
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border bg-white transition ${course.isActive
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
        {!loading && courses.length > 0 && (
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

      {/* Course Modal */}
      <CourseModal
        open={modalOpen}
        onClose={() => {
          if (!saving) {
            setModalOpen(false);
            setSelectedCourse(null);
          }
        }}
        onSubmit={handleSubmit}
        saving={saving}
        course={selectedCourse}
      />
    </div>
  );
}