"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  CalendarOff,
  RefreshCw,
  Save,
  Search,
  Check,
  AlertCircle,
  Sparkles,
} from "lucide-react";

import instituteAttendanceService from "@/services/instituteAttendanceService";
import instituteBatchService from "@/services/instituteBatchService";

const STATUS_OPTIONS = [
  {
    value: "PRESENT",
    label: "Present",
    icon: CheckCircle2,
    activeClass: "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm",
    dotClass: "bg-emerald-500",
  },
  {
    value: "ABSENT",
    label: "Absent",
    icon: XCircle,
    activeClass: "border-rose-500 bg-rose-50 text-rose-700 shadow-sm",
    dotClass: "bg-rose-500",
  },
  {
    value: "LATE",
    label: "Late",
    icon: Clock,
    activeClass: "border-amber-500 bg-amber-50 text-amber-700 shadow-sm",
    dotClass: "bg-amber-500",
  },
  {
    value: "LEAVE",
    label: "Leave",
    icon: CalendarOff,
    activeClass: "border-sky-500 bg-sky-50 text-sky-700 shadow-sm",
    dotClass: "bg-sky-500",
  },
];

function getToday() {
  const date = new Date();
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
  return data?.records || data?.attendance || data?.students || data?.items || [];
}

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "S";
}

function SummaryCard({ title, count, icon: Icon, gradient, badge }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <h3 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            {count}
          </h3>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-md ${gradient}`}
        >
          <Icon size={22} />
        </div>
      </div>

      {badge && (
        <p className="mt-3 text-xs font-medium text-slate-500">{badge}</p>
      )}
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
        selectedDate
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
        }))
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

    return students.filter(
      (student) =>
        student.name?.toLowerCase().includes(term) ||
        student.admissionNumber?.toLowerCase().includes(term) ||
        student.phone?.toLowerCase().includes(term)
    );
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
      (student) => !attendance[String(student.id)]
    );

    if (unmarkedStudents.length > 0) {
      setError(
        `Please mark attendance for all students. ${unmarkedStudents.length} students are unmarked.`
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
    (batch) => String(batch.id) === String(selectedBatch)
  );

  const attendancePercentage =
    summary.total > 0
      ? Math.round(((summary.PRESENT + summary.LATE) / summary.total) * 100)
      : 0;

  return (
    <div className="space-y-6 pb-24">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles size={13} />
            Daily Register
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Attendance Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Mark, track and manage daily student attendance in real time.
          </p>
        </div>

        <button
          onClick={fetchAttendance}
          disabled={loadingAttendance || !selectedBatch}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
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
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {/* Batch & Date Selector Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Select Batch
            </label>
            <select
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              disabled={loadingBatches}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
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
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Attendance Date
            </label>
            <input
              type="date"
              value={selectedDate}
              max={getToday()}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm font-medium text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        {selectedBatchDetails && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-gradient-to-r from-indigo-50 via-violet-50 to-indigo-50 p-3.5 text-sm text-indigo-900">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-3 py-1.5 font-semibold shadow-sm">
              <BookOpen size={15} className="text-indigo-600" />
              {selectedBatchDetails.course?.name || "Course"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-3 py-1.5 font-semibold shadow-sm">
              <Users size={15} className="text-indigo-600" />
              {selectedBatchDetails.name}
            </span>
            {selectedBatchDetails.startTime && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-3 py-1.5 font-semibold shadow-sm">
                <Clock size={15} className="text-indigo-600" />
                {selectedBatchDetails.startTime}
                {selectedBatchDetails.endTime
                  ? ` - ${selectedBatchDetails.endTime}`
                  : ""}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <SummaryCard
          title="Total Students"
          count={summary.total}
          icon={Users}
          gradient="bg-gradient-to-br from-indigo-500 to-blue-600"
        />
        <SummaryCard
          title="Present"
          count={summary.PRESENT}
          icon={CheckCircle2}
          gradient="bg-gradient-to-br from-emerald-500 to-green-600"
        />
        <SummaryCard
          title="Absent"
          count={summary.ABSENT}
          icon={XCircle}
          gradient="bg-gradient-to-br from-rose-500 to-red-600"
        />
        <SummaryCard
          title="Late"
          count={summary.LATE}
          icon={Clock}
          gradient="bg-gradient-to-br from-amber-400 to-orange-500"
        />
        <SummaryCard
          title="Leave"
          count={summary.LEAVE}
          icon={CalendarOff}
          gradient="bg-gradient-to-br from-sky-500 to-blue-500"
        />
      </div>

      {/* Attendance Progress */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Today&apos;s Attendance Rate
            </h3>
            <p className="text-xs text-slate-500">
              Present and late students counted as attended.
            </p>
          </div>
          <span className="rounded-xl bg-indigo-50 px-3 py-1 text-lg font-extrabold text-indigo-600">
            {attendancePercentage}%
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-500"
            style={{ width: `${attendancePercentage}%` }}
          />
        </div>

        <p className="mt-2 text-xs font-medium text-slate-500">
          {summary.total - summary.unmarked} of {summary.total} students marked
        </p>
      </div>

      {/* Student Attendance Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Student List
            </h2>
            <p className="text-xs text-slate-500">
              Choose attendance status and add optional remarks.
            </p>
          </div>

          <div className="relative w-full lg:max-w-xs">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, admission no..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        {/* Bulk Actions */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <span className="mr-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            Mark All:
          </span>
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => setAllStatus(option.value)}
              disabled={!students.length || loadingAttendance}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50"
            >
              {option.label}
            </button>
          ))}
        </div>

        {loadingAttendance ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-slate-500">
            <RefreshCw size={24} className="animate-spin text-indigo-600" />
            <p className="text-sm font-medium">Loading attendance records...</p>
          </div>
        ) : !selectedBatch ? (
          <div className="py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <CalendarDays size={26} />
            </div>
            <p className="mt-3 font-bold text-slate-800">Select a batch</p>
            <p className="mt-1 text-sm text-slate-500">
              Choose a batch above to load students.
            </p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Users size={26} />
            </div>
            <p className="mt-3 font-bold text-slate-800">No students found</p>
            <p className="mt-1 text-sm text-slate-500">
              No student records match this batch or search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Student</th>
                  <th className="px-5 py-3.5 font-bold">Admission No.</th>
                  <th className="px-5 py-3.5 font-bold">Attendance Status</th>
                  <th className="px-5 py-3.5 font-bold">Remarks</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => {
                  const studentId = String(student.id);
                  const currentStatus = attendance[studentId];

                  return (
                    <tr
                      key={student.id}
                      className="transition hover:bg-indigo-50/30"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white shadow-sm">
                            {getInitials(student.name)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">
                              {student.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {student.phone || "No phone number"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-600">
                          {student.admissionNumber || "—"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1.5">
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
                                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${active
                                    ? option.activeClass
                                    : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50"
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
                          placeholder="Add remark..."
                          className="w-full min-w-40 rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 text-xs outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Sticky Footer */}
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white/90 px-5 py-4 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            {summary.unmarked > 0 ? (
              <>
                <AlertCircle size={15} className="text-amber-500" />
                <span>
                  <strong className="text-slate-800">{summary.unmarked}</strong>{" "}
                  students still need attendance marking.
                </span>
              </>
            ) : (
              <>
                <Check size={15} className="text-emerald-500" />
                <span>All students have been marked.</span>
              </>
            )}
          </div>

          <button
            onClick={handleSave}
            disabled={
              saving ||
              loadingAttendance ||
              students.length === 0 ||
              summary.unmarked > 0
            }
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-200 transition hover:from-indigo-700 hover:to-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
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