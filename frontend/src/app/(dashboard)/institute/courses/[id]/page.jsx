"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Pencil,
  RefreshCw,
  IndianRupee,
  Clock,
  Users,
  CalendarDays,
  GraduationCap,
  Power,
  X,
} from "lucide-react";

import instituteCourseService from "@/services/instituteCourseService";

const inputClass =
  "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function StatusBadge({ active }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"
      }`}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function EditCourseModal({ open, course, onClose, onSave, saving }) {
  const [form, setForm] = useState({
    name: "",
    description: "",
    duration: "",
    fees: "",
    isActive: true,
  });

  useEffect(() => {
    if (open && course) {
      setForm({
        name: course.name || "",
        description: course.description || "",
        duration: course.duration ?? "",
        fees: course.fees ?? "",
        isActive: course.isActive ?? true,
      });
    }
  }, [open, course]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();

    onSave({
      ...form,
      duration: form.duration === "" ? null : Number(form.duration),
      fees: Number(form.fees),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Edit Course</h2>
            <p className="mt-1 text-xs text-gray-500">
              Update course information.
            </p>
          </div>

          <button
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Course Name *
            </label>
            <input
              required
              minLength={2}
              maxLength={100}
              className={inputClass}
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  name: e.target.value,
                }))
              }
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Description
            </label>
            <textarea
              rows={4}
              className={inputClass}
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Duration (Days)
              </label>
              <input
                type="number"
                min="1"
                className={inputClass}
                value={form.duration}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    duration: e.target.value,
                  }))
                }
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Fees (₹) *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                className={inputClass}
                value={form.fees}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    fees: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  isActive: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-gray-300"
            />
            Course is active
          </label>

          <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving && <RefreshCw size={15} className="animate-spin" />}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function InstituteCourseDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params?.id;

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchCourse = useCallback(async () => {
    if (!courseId) return;

    try {
      setLoading(true);
      setError("");

      const response = await instituteCourseService.getCourseById(courseId);

      const data = response?.data ?? response;

      setCourse(data?.course || data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load course details.");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  const handleUpdate = async (form) => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await instituteCourseService.updateCourse(courseId, form);

      setModalOpen(false);
      setSuccess("Course updated successfully.");

      await fetchCourse();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update course.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async () => {
    if (!course) return;

    const nextStatus = !course.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } this course?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await instituteCourseService.updateCourseStatus(courseId, nextStatus);

      setSuccess(
        `Course ${nextStatus ? "activated" : "deactivated"} successfully.`,
      );

      await fetchCourse();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update course status.",
      );
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
        <RefreshCw size={20} className="animate-spin" />
        Loading course details...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => router.push("/institute/courses")}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to Courses
        </button>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error || "Course not found."}
        </div>
      </div>
    );
  }

  const batches = course.batches || [];
  const students = course.students || [];
  const batchCount = course._count?.batches ?? batches.length;
  const studentCount = course._count?.students ?? students.length;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            onClick={() => router.push("/institute/courses")}
            className="mb-3 flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
          >
            <ArrowLeft size={17} />
            Back to Courses
          </button>

          <h1 className="text-2xl font-bold text-gray-900">Course Details</h1>
          <p className="mt-1 text-sm text-gray-500">
            View and manage course information.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            <Pencil size={16} />
            Edit Course
          </button>

          <button
            onClick={handleStatusChange}
            className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold ${
              course.isActive
                ? "bg-red-50 text-red-600 hover:bg-red-100"
                : "bg-green-50 text-green-700 hover:bg-green-100"
            }`}
          >
            <Power size={16} />
            {course.isActive ? "Deactivate" : "Activate"}
          </button>
        </div>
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

      {/* Course Overview */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BookOpen size={28} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-900">{course.name}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
                {course.description || "No course description available."}
              </p>
              <div className="mt-3">
                <StatusBadge active={course.isActive} />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-gray-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-gray-500">Course Fees</p>
            <p className="mt-2 flex items-center gap-1 text-lg font-bold text-gray-900">
              <IndianRupee size={17} />
              {formatCurrency(course.fees)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Duration</p>
            <p className="mt-2 flex items-center gap-2 text-lg font-bold text-gray-900">
              <Clock size={17} className="text-gray-400" />
              {course.duration ? `${course.duration} Days` : "Not specified"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Total Batches</p>
            <p className="mt-2 flex items-center gap-2 text-lg font-bold text-gray-900">
              <Users size={17} className="text-gray-400" />
              {batchCount}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Enrolled Students</p>
            <p className="mt-2 flex items-center gap-2 text-lg font-bold text-gray-900">
              <GraduationCap size={18} className="text-gray-400" />
              {studentCount}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-gray-100 pt-5 sm:grid-cols-2">
          <div>
            <p className="text-xs text-gray-500">Created At</p>
            <p className="mt-1 text-sm font-medium text-gray-800">
              {course.createdAt
                ? new Date(course.createdAt).toLocaleDateString("en-IN")
                : "—"}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Last Updated</p>
            <p className="mt-1 text-sm font-medium text-gray-800">
              {course.updatedAt
                ? new Date(course.updatedAt).toLocaleDateString("en-IN")
                : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Batches */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">Associated Batches</h2>
            <p className="mt-1 text-xs text-gray-500">
              Batches created under this course.
            </p>
          </div>

          <Link
            href="/institute/batches"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            Manage Batches
          </Link>
        </div>

        {batches.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <CalendarDays size={32} className="mx-auto text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-700">
              No batch details available
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Create a batch and assign it to this course.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Batch Name</th>
                  <th className="px-5 py-3 font-medium">Start Date</th>
                  <th className="px-5 py-3 font-medium">End Date</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((batch) => (
                  <tr key={batch.id} className="border-t border-gray-100">
                    <td className="px-5 py-4 font-medium text-gray-800">
                      {batch.name}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {batch.startDate
                        ? new Date(batch.startDate).toLocaleDateString("en-IN")
                        : "—"}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {batch.endDate
                        ? new Date(batch.endDate).toLocaleDateString("en-IN")
                        : "—"}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge active={batch.isActive} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Students */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">Enrolled Students</h2>
          <p className="mt-1 text-xs text-gray-500">
            Students assigned to this course.
          </p>
        </div>

        {students.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <GraduationCap size={32} className="mx-auto text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-700">
              No student details available
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Students assigned to this course will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-5 py-3 font-medium">Admission No.</th>
                  <th className="px-5 py-3 font-medium">Phone</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id} className="border-t border-gray-100">
                    <td className="px-5 py-4">
                      <Link
                        href={`/institute/students/${student.id}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {student.name}
                      </Link>
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {student.admissionNumber || "—"}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {student.phone || "—"}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge active={student.status === "ACTIVE"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <EditCourseModal
        open={modalOpen}
        course={course}
        onClose={() => !saving && setModalOpen(false)}
        onSave={handleUpdate}
        saving={saving}
      />
    </div>
  );
}
