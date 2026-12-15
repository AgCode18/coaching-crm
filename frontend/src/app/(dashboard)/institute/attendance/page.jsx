"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  CalendarOff,
  RefreshCw,
  Save,
  Search,
  ClipboardCheck,
} from "lucide-react";

import instituteAttendanceService from "@/services/instituteAttendanceService";
import instituteBatchService from "@/services/instituteBatchService";

const STATUS_OPTIONS = [
  {
    value: "PRESENT",
    label: "Present",
    icon: CheckCircle2,
    activeClass: "border-green-500 bg-green-50 text-green-700",
  },
  {
    value: "ABSENT",
    label: "Absent",
    icon: XCircle,
    activeClass: "border-red-500 bg-red-50 text-red-700",
  },
  {
    value: "LATE",
    label: "Late",
    icon: Clock,
    activeClass: "border-yellow-500 bg-yellow-50 text-yellow-700",
  },
  {
    value: "LEAVE",
    label: "Leave",
    icon: CalendarOff,
    activeClass: "border-blue-500 bg-blue-50 text-blue-700",
  },
];

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDateValue(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function extractData(response) {
  return response?.data ?? response;
}

function extractStudents(response) {
  const data = extractData(response);

  if (Array.isArray(data)) return data;

  return (
    data?.records || data?.attendance || data?.students || data?.items || []
  );
}

function SummaryCard({ title, count, icon: Icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
    yellow: "bg-yellow-50 text-yellow-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{title}</p>
        <div className={`rounded-lg p-2 ${colors[color]}`}>
          <Icon size={20} />
        </div>
      </div>

      <h3 className="mt-3 text-2xl font-bold text-gray-900">{count}</h3>
    </div>
  );
}

export default function InstituteAttendancePage() {
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState("");
  const [selectedDate, setSelectedDate] = useState(getToday());

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});

  const [search, setSearch] = useState("");
  const [remarks, setRemarks] = useState({});

  const [loadingBatches, setLoadingBatches] = useState(true);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchBatches = useCallback(async () => {
    try {
      setLoadingBatches(true);

      const response = await instituteBatchService.getBatches({
        page: 1,
        limit: 100,
        isActive: "true",
      });

      const data = extractData(response);

      const batchList = Array.isArray(data)
        ? data
        : data?.batches || data?.items || [];

      setBatches(batchList);

      if (batchList.length > 0) {
        setSelectedBatch((current) => current || String(batchList[0].id));
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load batches.");
    } finally {
      setLoadingBatches(false);
    }
  }, []);

  const fetchAttendance = useCallback(async () => {
    if (!selectedBatch || !selectedDate) {
      setStudents([]);
      setAttendance({});
      setRemarks({});
      return;
    }

    try {
      setLoadingAttendance(true);
      setError("");
      setSuccess("");

      const response = await instituteAttendanceService.getBatchAttendance(
        selectedBatch,
        selectedDate,
      );

      const records = extractStudents(response);

      const mappedAttendance = {};
      const mappedRemarks = {};

      records.forEach((record) => {
        const student = record.student || record;

        if (!student?.id) return;

        mappedAttendance[String(student.id)] = record.status || "PRESENT";

        mappedRemarks[String(student.id)] = record.remarks || "";
      });

      setStudents(
        records.map((record) => ({
          ...(record.student || record),
          attendanceId: record.id,
          attendanceStatus: record.status,
        })),
      );

      setAttendance(mappedAttendance);
      setRemarks(mappedRemarks);
    } catch (err) {
      setStudents([]);
      setAttendance({});
      setRemarks({});

      setError(err.response?.data?.message || "Unable to load attendance.");
    } finally {
      setLoadingAttendance(false);
    }
  }, [selectedBatch, selectedDate]);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return students;

    return students.filter((student) => {
      return (
        student.name?.toLowerCase().includes(term) ||
        student.admissionNumber?.toLowerCase().includes(term) ||
        student.phone?.toLowerCase().includes(term)
      );
    });
  }, [students, search]);

  const summary = useMemo(() => {
    const result = {
      total: students.length,
      PRESENT: 0,
      ABSENT: 0,
      LATE: 0,
      LEAVE: 0,
      unmarked: 0,
    };

    students.forEach((student) => {
      const status = attendance[String(student.id)];

      if (result[status] !== undefined) {
        result[status] += 1;
      } else {
        result.unmarked += 1;
      }
    });

    return result;
  }, [students, attendance]);

  const setStudentStatus = (studentId, status) => {
    setAttendance((prev) => ({
      ...prev,
      [String(studentId)]: status,
    }));
  };

  const setAllStatus = (status) => {
    const updated = {};

    students.forEach((student) => {
      updated[String(student.id)] = status;
    });

    setAttendance(updated);
  };

  const handleRemarkChange = (studentId, value) => {
    setRemarks((prev) => ({
      ...prev,
      [String(studentId)]: value,
    }));
  };

  const handleSave = async () => {
    if (!selectedBatch) {
      setError("Please select a batch.");
      return;
    }

    if (!students.length) {
      setError("No students available for this batch.");
      return;
    }

    const unmarkedStudents = students.filter(
      (student) => !attendance[String(student.id)],
    );

    if (unmarkedStudents.length > 0) {
      setError(
        `Please mark attendance for all students. ${unmarkedStudents.length} students are unmarked.`,
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const records = students.map((student) => ({
        studentId: student.id,
        status: attendance[String(student.id)],
        remarks: remarks[String(student.id)] || "",
      }));

      await instituteAttendanceService.markAttendance({
        batchId: Number(selectedBatch),
        date: selectedDate,
        records,
      });

      setSuccess("Attendance saved successfully.");

      await fetchAttendance();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save attendance.");
    } finally {
      setSaving(false);
    }
  };

  const selectedBatchDetails = batches.find(
    (batch) => String(batch.id) === String(selectedBatch),
  );

  const attendancePercentage =
    summary.total > 0
      ? Math.round(((summary.PRESENT + summary.LATE) / summary.total) * 100)
      : 0;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Attendance Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Mark and manage daily student attendance.
          </p>
        </div>

        <button
          onClick={fetchAttendance}
          disabled={loadingAttendance || !selectedBatch}
          className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loadingAttendance ? "animate-spin" : ""}
          />
          Refresh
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

      {/* Selection */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-5 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Select Batch
          </label>

          <select
            value={selectedBatch}
            onChange={(e) => setSelectedBatch(e.target.value)}
            disabled={loadingBatches}
            className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">
              {loadingBatches ? "Loading batches..." : "Select Batch"}
            </option>

            {batches.map((batch) => (
              <option key={batch.id} value={batch.id}>
                {batch.name}
                {batch.course?.name ? ` - ${batch.course.name}` : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            Attendance Date
          </label>

          <input
            type="date"
            value={selectedDate}
            max={getToday()}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-blue-500"
          />
        </div>

        {selectedBatchDetails && (
          <div className="md:col-span-2">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
              <span className="flex items-center gap-2 font-medium">
                <BookOpen size={16} />
                {selectedBatchDetails.course?.name || "Course"}
              </span>

              <span className="flex items-center gap-2">
                <Users size={16} />
                {selectedBatchDetails.name}
              </span>

              {selectedBatchDetails.startTime && (
                <span className="flex items-center gap-2">
                  <Clock size={16} />
                  {selectedBatchDetails.startTime}
                  {selectedBatchDetails.endTime
                    ? ` - ${selectedBatchDetails.endTime}`
                    : ""}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <SummaryCard
          title="Total Students"
          count={summary.total}
          icon={Users}
          color="blue"
        />

        <SummaryCard
          title="Present"
          count={summary.PRESENT}
          icon={CheckCircle2}
          color="green"
        />

        <SummaryCard
          title="Absent"
          count={summary.ABSENT}
          icon={XCircle}
          color="red"
        />

        <SummaryCard
          title="Late"
          count={summary.LATE}
          icon={Clock}
          color="yellow"
        />

        <SummaryCard
          title="Leave"
          count={summary.LEAVE}
          icon={CalendarOff}
          color="purple"
        />
      </div>

      {/* Attendance Percentage */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-gray-900">
              Attendance Percentage
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              Present and late students counted as attended.
            </p>
          </div>

          <span className="text-xl font-bold text-blue-600">
            {attendancePercentage}%
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${attendancePercentage}%` }}
          />
        </div>

        <p className="mt-2 text-xs text-gray-500">
          {summary.total - summary.unmarked} of {summary.total} students marked
        </p>
      </div>

      {/* Student Attendance */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-gray-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">Student Attendance</h2>
            <p className="mt-1 text-xs text-gray-500">
              Select the attendance status for each student.
            </p>
          </div>

          <div className="relative w-full lg:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search students..."
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Bulk Actions */}
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 bg-gray-50 px-5 py-3">
          <span className="mr-2 text-xs font-semibold text-gray-500">
            MARK ALL:
          </span>

          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => setAllStatus(option.value)}
              disabled={!students.length || loadingAttendance}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 hover:border-blue-300 hover:text-blue-600 disabled:opacity-50"
            >
              {option.label}
            </button>
          ))}
        </div>

        {loadingAttendance ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
            <RefreshCw size={20} className="animate-spin" />
            Loading attendance...
          </div>
        ) : !selectedBatch ? (
          <div className="py-16 text-center">
            <CalendarDays size={38} className="mx-auto text-gray-300" />
            <p className="mt-3 font-medium text-gray-700">Select a batch</p>
            <p className="mt-1 text-sm text-gray-500">
              Choose a batch to view its students.
            </p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={38} className="mx-auto text-gray-300" />
            <p className="mt-3 font-medium text-gray-700">No students found</p>
            <p className="mt-1 text-sm text-gray-500">
              No student records are available for this batch.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Student</th>
                  <th className="px-5 py-4 font-medium">Admission No.</th>
                  <th className="px-5 py-4 font-medium">Attendance Status</th>
                  <th className="px-5 py-4 font-medium">Remarks</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map((student) => {
                  const studentId = String(student.id);
                  const currentStatus = attendance[studentId];

                  return (
                    <tr
                      key={student.id}
                      className="border-t border-gray-100 hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900">
                          {student.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {student.phone || "No phone number"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {student.admissionNumber || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          {STATUS_OPTIONS.map((option) => {
                            const Icon = option.icon;
                            const active = currentStatus === option.value;

                            return (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() =>
                                  setStudentStatus(studentId, option.value)
                                }
                                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                                  active
                                    ? option.activeClass
                                    : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
                                }`}
                              >
                                <Icon size={14} />
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <input
                          value={remarks[studentId] || ""}
                          onChange={(e) =>
                            handleRemarkChange(studentId, e.target.value)
                          }
                          placeholder="Optional remarks"
                          className="w-full min-w-40 rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50 px-5 py-4">
          <div className="text-xs text-gray-500">
            {summary.unmarked > 0
              ? `${summary.unmarked} students still need attendance marking.`
              : "All students have been marked."}
          </div>

          <button
            onClick={handleSave}
            disabled={
              saving ||
              loadingAttendance ||
              students.length === 0 ||
              summary.unmarked > 0
            }
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <RefreshCw size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}

            {saving ? "Saving Attendance..." : "Save Attendance"}
          </button>
        </div>
      </div>
    </div>
  );
}
