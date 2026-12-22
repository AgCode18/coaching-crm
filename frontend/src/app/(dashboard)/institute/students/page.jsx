"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Eye,
  UserCheck,
  UserX,
  X,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Filter,
} from "lucide-react";

import instituteStudentService from "@/services/instituteStudentService";
import api from "@/lib/api";

const initialForm = {
  admissionNumber: "",
  name: "",
  email: "",
  phone: "",
  gender: "",
  dateOfBirth: "",
  guardianName: "",
  guardianPhone: "",
  address: "",
  courseId: "",
  batchId: "",
  status: "ACTIVE",
};

const inputClass =
  "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function StatusBadge({ status }) {
  const styles = {
    ACTIVE: "bg-green-50 text-green-700",
    INACTIVE: "bg-gray-100 text-gray-600",
    COMPLETED: "bg-blue-50 text-blue-700",
    DROPPED: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status] || "bg-gray-100 text-gray-600"
        }`}
    >
      {status || "UNKNOWN"}
    </span>
  );
}

function StudentModal({
  open,
  onClose,
  onSubmit,
  saving,
  student,
  courses,
  batches,
  error,
}) {
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    if (!open) return;

    setForm(
      student
        ? {
          admissionNumber: student.admissionNumber || "",
          name: student.name || "",
          email: student.email || "",
          phone: student.phone || "",
          gender: student.gender || "",
          dateOfBirth: student.dateOfBirth
            ? new Date(student.dateOfBirth).toISOString().slice(0, 10)
            : "",
          guardianName: student.guardianName || "",
          guardianPhone: student.guardianPhone || "",
          address: student.address || "",
          courseId: student.courseId ? String(student.courseId) : "",
          batchId: student.batchId ? String(student.batchId) : "",
          status: student.status || "ACTIVE",
        }
        : initialForm,
    );
  }, [student, open]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "courseId" ? { batchId: "" } : {}),
    }));
  };

  const filteredBatches = batches.filter(
    (batch) =>
      !form.courseId || String(batch.courseId) === String(form.courseId),
  );

  const handleSubmit = (e) => {
    e.preventDefault();

    const payload = {
      admissionNumber: form.admissionNumber.trim() || undefined,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      gender: form.gender || null,
      dateOfBirth: form.dateOfBirth || null,
      guardianName: form.guardianName.trim() || null,
      guardianPhone: form.guardianPhone.trim() || null,
      address: form.address.trim() || null,
      courseId: form.courseId ? Number(form.courseId) : null,
      batchId: form.batchId ? Number(form.batchId) : null,
      status: form.status || "ACTIVE",
    };

    onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {student ? "Edit Student" : "Add New Student"}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Enter student admission and contact details.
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
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-gray-800">
              Personal Information
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Admission Number {student ? "*" : "(Optional)"}
                </label>
                <input
                  name="admissionNumber"
                  value={form.admissionNumber}
                  onChange={handleChange}
                  required={Boolean(student)}
                  maxLength={50}
                  className={inputClass}
                  placeholder="Auto-generated if left empty"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Student Name *
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  minLength={2}
                  maxLength={100}
                  className={inputClass}
                  placeholder="Enter student name"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="student@example.com"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Phone Number *
                </label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  required
                  maxLength={20}
                  className={inputClass}
                  placeholder="Enter phone number"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Gender
                </label>
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select Gender</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Date of Birth
                </label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={form.dateOfBirth}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-4">
            <h3 className="mb-3 text-sm font-semibold text-gray-800">
              Guardian Information
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Guardian Name
                </label>
                <input
                  name="guardianName"
                  value={form.guardianName}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter guardian name"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Guardian Phone
                </label>
                <input
                  name="guardianPhone"
                  value={form.guardianPhone}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Enter guardian phone"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-4">
            <h3 className="mb-3 text-sm font-semibold text-gray-800">
              Course and Batch
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Course
                </label>
                <select
                  name="courseId"
                  value={form.courseId}
                  onChange={handleChange}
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
                  Batch
                </label>
                <select
                  name="batchId"
                  value={form.batchId}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select Batch</option>
                  {filteredBatches.map((batch) => (
                    <option key={batch.id} value={batch.id}>
                      {batch.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-4">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Address
            </label>
            <textarea
              name="address"
              value={form.address}
              onChange={handleChange}
              rows={3}
              className={inputClass}
              placeholder="Enter student address"
            />
          </div>

          {student && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Student Status
              </label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="COMPLETED">Completed</option>
                <option value="DROPPED">Dropped</option>
              </select>
            </div>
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
                : student
                  ? "Update Student"
                  : "Create Student"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function InstituteStudentsPage() {
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [gender, setGender] = useState("");
  const [courseId, setCourseId] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
    limit: 10,
  });

  const [summary, setSummary] = useState({ total: 0, active: 0, inactive: 0, completed: 0, dropped: 0 });

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getArray = (response, keys = []) => {
    const data = response?.data ?? response;

    if (Array.isArray(data)) return data;

    for (const key of keys) {
      if (Array.isArray(data?.[key])) return data[key];
    }

    return [];
  };

  const fetchOptions = useCallback(async () => {
    try {
      const [courseResponse, batchResponse] = await Promise.all([
        api.get("/institute/courses", {
          params: { limit: 1000 },
        }),
        api.get("/institute/batches", {
          params: { limit: 1000 },
        }),
      ]);

      setCourses(getArray(courseResponse.data, ["courses", "items"]));

      setBatches(getArray(batchResponse.data, ["batches", "items"]));
    } catch {
      setCourses([]);
      setBatches([]);
    }
  }, []);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await instituteStudentService.getStudents({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: status || undefined,
        gender: gender || undefined,
        courseId: courseId || undefined,
      });

      const data = response?.data ?? response;

      setStudents(
        Array.isArray(data) ? data : data?.students || data?.items || [],
      );

      setSummary(response?.summary ?? data?.summary ?? { total: 0, active: 0, inactive: 0, completed: 0, dropped: 0 });

      setPagination(
        response?.pagination ||
        data?.pagination || {
          total: 0,
          totalPages: 1,
          limit: 10,
        },
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load students.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, gender, courseId]);

  useEffect(() => {
    fetchOptions();
  }, [fetchOptions]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const openCreateModal = () => {
    setSelectedStudent(null);
    setModalOpen(true);
    setError("");
  };

  const openEditModal = (student) => {
    setSelectedStudent(student);
    setModalOpen(true);
    setError("");
  };

  const handleSubmit = async (form) => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (selectedStudent) {
        await instituteStudentService.updateStudent(selectedStudent.id, form);
        setSuccess("Student updated successfully.");
      } else {
        await instituteStudentService.createStudent(form);
        setSuccess("Student created successfully.");
      }

      setModalOpen(false);
      setSelectedStudent(null);

      if (!selectedStudent && page !== 1) {
        setPage(1);
      } else {
        await fetchStudents();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save student.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (student) => {
    const nextStatus = student.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    const confirmed = window.confirm(
      `Are you sure you want to ${nextStatus === "ACTIVE" ? "activate" : "deactivate"
      } ${student.name}?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await instituteStudentService.updateStudentStatus(student.id, nextStatus);

      setSuccess(`Student ${nextStatus.toLowerCase()} successfully.`);
      await fetchStudents();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update student status.",
      );
    }
  };

  const totalPages = Math.max(1, pagination.totalPages || 1);

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Student Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage admissions, student profiles and enrollment details.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Student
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
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Students</p>
              <h3 className="mt-2 text-2xl font-bold text-gray-900">
                {summary.total}
              </h3>
            </div>
            <Users size={26} className="text-blue-600" />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Active Students</p>
              <h3 className="mt-2 text-2xl font-bold text-green-600">
                {summary.active}
              </h3>
            </div>
            <UserCheck size={26} className="text-green-600" />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Courses Available</p>
              <h3 className="mt-2 text-2xl font-bold text-purple-600">
                {courses.length}
              </h3>
            </div>
            <GraduationCap size={26} className="text-purple-600" />
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Filter size={16} />
          Search and Filters
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, admission no, phone..."
              className={`${inputClass} pl-9`}
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="COMPLETED">Completed</option>
            <option value="DROPPED">Dropped</option>
          </select>

          <select
            value={gender}
            onChange={(e) => {
              setGender(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="">All Gender</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </select>

          <select
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="">All Courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex justify-end">
          <button
            onClick={fetchStudents}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </div>

      {/* Student Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">Students</h2>
          <p className="mt-1 text-xs text-gray-500">
            {pagination.total || 0} records found
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
            <RefreshCw size={20} className="animate-spin" />
            Loading students...
          </div>
        ) : students.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <Users size={40} className="text-gray-300" />
            <h3 className="mt-3 font-semibold text-gray-800">
              No students found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Add your first student or change your search filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-xs uppercase text-gray-500">
                  <th className="px-5 py-4 font-medium">Student</th>
                  <th className="px-5 py-4 font-medium">Admission No.</th>
                  <th className="px-5 py-4 font-medium">Course / Batch</th>
                  <th className="px-5 py-4 font-medium">Phone</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody>
                {students.map((student) => (
                  <tr
                    key={student.id}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 font-semibold text-blue-700">
                          {student.name?.charAt(0)?.toUpperCase() || "S"}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">
                            {student.name}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {student.email || "No email"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-700">
                      {student.admissionNumber}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">
                        {student.course?.name || "—"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {student.batch?.name || "No batch"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {student.phone || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={student.status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/institute/students/${student.id}`}
                          title="View student"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Eye size={16} />
                        </Link>

                        <button
                          onClick={() => openEditModal(student)}
                          title="Edit student"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleStatusChange(student)}
                          title={
                            student.status === "ACTIVE"
                              ? "Deactivate"
                              : "Activate"
                          }
                          className={`rounded-lg border p-2 ${student.status === "ACTIVE"
                              ? "border-red-100 text-red-600 hover:bg-red-50"
                              : "border-green-100 text-green-600 hover:bg-green-50"
                            }`}
                        >
                          {student.status === "ACTIVE" ? (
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
        {!loading && students.length > 0 && (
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

      {/* Student Modal */}
      <StudentModal
        open={modalOpen}
        onClose={() => {
          if (!saving) {
            setModalOpen(false);
            setSelectedStudent(null);
          }
        }}
        onSubmit={handleSubmit}
        saving={saving}
        student={selectedStudent}
        courses={courses}
        batches={batches}
        error={error}
      />
    </div>
  );
}