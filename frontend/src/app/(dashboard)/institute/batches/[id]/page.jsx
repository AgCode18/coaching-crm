"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Users,
  BookOpen,
  Pencil,
  Power,
  RefreshCw,
  GraduationCap,
  X,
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

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function BatchEditModal({ open, batch, courses, onClose, onSave, saving }) {
  const [form, setForm] = useState({
    courseId: "",
    name: "",
    startDate: "",
    endDate: "",
    startTime: "",
    endTime: "",
    days: [],
    maxStudents: "",
    description: "",
  });

  useEffect(() => {
    if (!open || !batch) return;

    setForm({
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
    });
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

    onSave({
      ...form,
      maxStudents: form.maxStudents === "" ? null : Number(form.maxStudents),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Edit Batch</h2>
            <p className="mt-1 text-xs text-gray-500">
              Update batch schedule and information.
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

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Course *
            </label>
            <select
              name="courseId"
              value={form.courseId}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="">Select Course</option>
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
                    type="button"
                    key={day}
                    onClick={() => toggleDay(day)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                      selected
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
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
              min="1"
              value={form.maxStudents}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Description
            </label>
            <textarea
              name="description"
              rows={3}
              value={form.description}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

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

export default function InstituteBatchDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const batchId = params?.id;

  const [batch, setBatch] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchBatch = useCallback(async () => {
    if (!batchId) return;

    try {
      setLoading(true);
      setError("");

      const response = await instituteBatchService.getBatchById(batchId);

      const data = response?.data ?? response;

      setBatch(data?.batch || data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load batch details.");
    } finally {
      setLoading(false);
    }
  }, [batchId]);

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

  useEffect(() => {
    fetchBatch();
    fetchCourses();
  }, [fetchBatch, fetchCourses]);

  const handleUpdate = async (form) => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await instituteBatchService.updateBatch(batchId, form);

      setModalOpen(false);
      setSuccess("Batch updated successfully.");

      await fetchBatch();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update batch.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async () => {
    if (!batch) return;

    const nextStatus = !batch.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } this batch?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await instituteBatchService.updateBatchStatus(batchId, nextStatus);

      setSuccess(
        `Batch ${nextStatus ? "activated" : "deactivated"} successfully.`,
      );

      await fetchBatch();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update batch status.");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
        <RefreshCw size={20} className="animate-spin" />
        Loading batch details...
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => router.push("/institute/batches")}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to Batches
        </button>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error || "Batch not found."}
        </div>
      </div>
    );
  }

  const students = batch.students || [];
  const studentCount = batch._count?.students ?? students.length;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            onClick={() => router.push("/institute/batches")}
            className="mb-3 flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
          >
            <ArrowLeft size={17} />
            Back to Batches
          </button>

          <h1 className="text-2xl font-bold text-gray-900">Batch Details</h1>
          <p className="mt-1 text-sm text-gray-500">
            View and manage batch information.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            <Pencil size={16} />
            Edit Batch
          </button>

          <button
            onClick={handleStatusChange}
            className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold ${
              batch.isActive
                ? "bg-red-50 text-red-600 hover:bg-red-100"
                : "bg-green-50 text-green-700 hover:bg-green-100"
            }`}
          >
            <Power size={16} />
            {batch.isActive ? "Deactivate" : "Activate"}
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

      {/* Overview */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <CalendarDays size={28} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-900">{batch.name}</h2>

              <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                <BookOpen size={16} />
                {batch.course?.name || "Course not available"}
              </p>

              <div className="mt-3">
                <StatusBadge active={batch.isActive} />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 border-t border-gray-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-gray-500">Start Date</p>
            <p className="mt-2 flex items-center gap-2 font-semibold text-gray-900">
              <CalendarDays size={16} className="text-gray-400" />
              {formatDate(batch.startDate)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">End Date</p>
            <p className="mt-2 flex items-center gap-2 font-semibold text-gray-900">
              <CalendarDays size={16} className="text-gray-400" />
              {formatDate(batch.endDate)}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Batch Timing</p>
            <p className="mt-2 flex items-center gap-2 font-semibold text-gray-900">
              <Clock size={16} className="text-gray-400" />
              {batch.startTime || "—"}
              {batch.endTime ? ` - ${batch.endTime}` : ""}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Students</p>
            <p className="mt-2 flex items-center gap-2 font-semibold text-gray-900">
              <Users size={16} className="text-gray-400" />
              {studentCount}
              {batch.maxStudents ? ` / ${batch.maxStudents}` : ""}
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-gray-100 pt-5">
          <p className="text-xs font-medium text-gray-500">Weekly Schedule</p>

          <div className="mt-3 flex flex-wrap gap-2">
            {Array.isArray(batch.days) && batch.days.length > 0 ? (
              batch.days.map((day) => (
                <span
                  key={day}
                  className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700"
                >
                  {day}
                </span>
              ))
            ) : (
              <span className="text-sm text-gray-500">
                Schedule not specified
              </span>
            )}
          </div>
        </div>

        {batch.description && (
          <div className="mt-6 border-t border-gray-100 pt-5">
            <p className="text-xs font-medium text-gray-500">Description</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">
              {batch.description}
            </p>
          </div>
        )}
      </div>

      {/* Course Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-gray-500">
              Associated Course
            </p>
            <h2 className="mt-2 text-lg font-semibold text-gray-900">
              {batch.course?.name || "Course information unavailable"}
            </h2>
            {batch.course?.fees != null && (
              <p className="mt-1 text-sm text-gray-500">
                Course fees: ₹
                {Number(batch.course.fees).toLocaleString("en-IN")}
              </p>
            )}
          </div>

          {batch.course?.id && (
            <Link
              href={`/institute/courses/${batch.course.id}`}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
            >
              View Course
            </Link>
          )}
        </div>
      </div>

      {/* Students */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">Enrolled Students</h2>
            <p className="mt-1 text-xs text-gray-500">
              Students assigned to this batch.
            </p>
          </div>

          <Link
            href="/institute/students"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            Manage Students
          </Link>
        </div>

        {students.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <GraduationCap size={34} className="mx-auto text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-700">
              No student details available
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Students assigned to this batch will appear here.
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

      <BatchEditModal
        open={modalOpen}
        batch={batch}
        courses={courses}
        onClose={() => !saving && setModalOpen(false)}
        onSave={handleUpdate}
        saving={saving}
      />
    </div>
  );
}
