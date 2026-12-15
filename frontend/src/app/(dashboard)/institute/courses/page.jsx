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
  Filter,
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
  "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function StatusBadge({ active }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
        active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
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
        : initialForm,
    );
  }, [course, open]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {course ? "Edit Course" : "Add New Course"}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Enter course details and pricing information.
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
              Course Name *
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
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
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
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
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
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Course Fees (₹) *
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
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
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
                className="h-4 w-4 rounded border-gray-300 text-blue-600"
              />
              Course is active
            </label>
          )}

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
        Array.isArray(data) ? data : data?.courses || data?.items || [],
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
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${course.name}?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await instituteCourseService.updateCourseStatus(course.id, nextStatus);

      setSuccess(
        `Course ${nextStatus ? "activated" : "deactivated"} successfully.`,
      );

      await fetchCourses();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update course status.",
      );
    }
  };

  const totalPages = Math.max(1, pagination.totalPages || 1);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Course Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create and manage courses offered by your institute.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Course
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

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Courses</p>
              <h3 className="mt-2 text-2xl font-bold text-gray-900">
                {pagination.total ?? courses.length}
              </h3>
            </div>
            <BookOpen size={26} className="text-blue-600" />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Active on Page</p>
              <h3 className="mt-2 text-2xl font-bold text-green-600">
                {courses.filter((item) => item.isActive).length}
              </h3>
            </div>
            <GraduationCap size={26} className="text-green-600" />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Batches on Page</p>
              <h3 className="mt-2 text-2xl font-bold text-purple-600">
                {courses.reduce(
                  (sum, item) => sum + (item._count?.batches || 0),
                  0,
                )}
              </h3>
            </div>
            <Users size={26} className="text-purple-600" />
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
            placeholder="Search course by name..."
            className={`${inputClass} pl-10`}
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
          className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Course Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">All Courses</h2>
          <p className="mt-1 text-xs text-gray-500">
            {pagination.total || 0} courses found
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
            <RefreshCw size={20} className="animate-spin" />
            Loading courses...
          </div>
        ) : courses.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <BookOpen size={40} className="text-gray-300" />
            <h3 className="mt-3 font-semibold text-gray-800">
              No courses found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Add your first course to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase text-gray-500">
                  <th className="px-5 py-4 font-medium">Course</th>
                  <th className="px-5 py-4 font-medium">Duration</th>
                  <th className="px-5 py-4 font-medium">Fees</th>
                  <th className="px-5 py-4 font-medium">Batches</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody>
                {courses.map((course) => (
                  <tr
                    key={course.id}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          <BookOpen size={19} />
                        </div>
                        <div className="max-w-xs">
                          <p className="font-semibold text-gray-900">
                            {course.name}
                          </p>
                          <p className="mt-1 truncate text-xs text-gray-500">
                            {course.description || "No description"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      <span className="flex items-center gap-1.5">
                        <Clock size={15} className="text-gray-400" />
                        {course.duration ? `${course.duration} days` : "—"}
                      </span>
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-800">
                      <span className="flex items-center gap-1">
                        <IndianRupee size={14} />
                        {formatCurrency(course.fees)}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {course._count?.batches ?? course.batches?.length ?? 0}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge active={course.isActive} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/institute/courses/${course.id}`}
                          title="View course"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Eye size={16} />
                        </Link>

                        <button
                          onClick={() => openEditModal(course)}
                          title="Edit course"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleStatusChange(course)}
                          title={
                            course.isActive
                              ? "Deactivate course"
                              : "Activate course"
                          }
                          className={`rounded-lg border p-2 ${
                            course.isActive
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
        {!loading && courses.length > 0 && (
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
