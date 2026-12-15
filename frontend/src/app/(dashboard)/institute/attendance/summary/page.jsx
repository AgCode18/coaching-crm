"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  CalendarOff,
  RefreshCw,
  TrendingUp,
  Filter,
  ClipboardList,
} from "lucide-react";

import instituteAttendanceService from "@/services/instituteAttendanceService";
import instituteBatchService from "@/services/instituteBatchService";

const COLORS = {
  PRESENT: {
    bar: "bg-green-500",
    badge: "bg-green-50 text-green-700",
  },
  ABSENT: {
    bar: "bg-red-500",
    badge: "bg-red-50 text-red-700",
  },
  LATE: {
    bar: "bg-yellow-500",
    badge: "bg-yellow-50 text-yellow-700",
  },
  LEAVE: {
    bar: "bg-blue-500",
    badge: "bg-blue-50 text-blue-700",
  },
};

function extractData(response) {
  return response?.data ?? response;
}

function SummaryCard({ title, value, subtitle, icon: Icon, color }) {
  const styles = {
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
        <div className={`rounded-lg p-2 ${styles[color]}`}>
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>

      {subtitle && <p className="mt-1 text-xs text-gray-500">{subtitle}</p>}
    </div>
  );
}

function ProgressBar({ value, color }) {
  const percentage = Math.min(100, Math.max(0, Number(value) || 0));

  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
      <div
        className={`h-full rounded-full transition-all ${color}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AttendanceSummaryPage() {
  const [batches, setBatches] = useState([]);
  const [summaryData, setSummaryData] = useState(null);

  const [batchId, setBatchId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchBatches = useCallback(async () => {
    try {
      const response = await instituteBatchService.getBatches({
        page: 1,
        limit: 100,
      });

      const data = extractData(response);

      setBatches(
        Array.isArray(data) ? data : data?.batches || data?.items || [],
      );
    } catch {
      setBatches([]);
    }
  }, []);

  const fetchSummary = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        batchId: batchId || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      };

      const response =
        await instituteAttendanceService.getAttendanceSummary(params);

      const data = extractData(response);

      setSummaryData(data?.summary || data);
    } catch (err) {
      setSummaryData(null);

      setError(
        err.response?.data?.message || "Unable to load attendance summary.",
      );
    } finally {
      setLoading(false);
    }
  }, [batchId, dateFrom, dateTo]);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const totals = useMemo(() => {
    const data = summaryData || {};

    const present = Number(data.present ?? data.PRESENT ?? 0);
    const absent = Number(data.absent ?? data.ABSENT ?? 0);
    const late = Number(data.late ?? data.LATE ?? 0);
    const leave = Number(data.leave ?? data.LEAVE ?? 0);

    const total =
      Number(data.totalRecords ?? data.total ?? 0) ||
      present + absent + late + leave;

    const attended = present + late;

    const percentage = total > 0 ? Math.round((attended / total) * 100) : 0;

    return {
      total,
      present,
      absent,
      late,
      leave,
      attended,
      percentage,
    };
  }, [summaryData]);

  const batchSummaries =
    summaryData?.batchSummaries || summaryData?.batches || [];

  const studentSummaries =
    summaryData?.studentSummaries || summaryData?.students || [];

  const dailySummaries =
    summaryData?.dailySummaries || summaryData?.daily || [];

  const handleReset = () => {
    setBatchId("");
    setDateFrom("");
    setDateTo("");
  };

  const hasFilters = batchId || dateFrom || dateTo;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div>
        <Link
          href="/institute/attendance"
          className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
        >
          <ArrowLeft size={16} />
          Back to Attendance
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Attendance Summary
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Analyze student attendance and batch performance.
            </p>
          </div>

          <button
            onClick={fetchSummary}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={18} className="text-gray-500" />
          <h2 className="font-semibold text-gray-900">Report Filters</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Select Batch
            </label>

            <select
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="">All Batches</option>

              {batches.map((batch) => (
                <option key={batch.id} value={batch.id}>
                  {batch.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              From Date
            </label>

            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              To Date
            </label>

            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={handleReset}
              disabled={!hasFilters}
              className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
          <RefreshCw size={20} className="animate-spin" />
          Loading attendance analytics...
        </div>
      ) : !summaryData ? (
        <div className="rounded-xl border border-gray-200 bg-white py-16 text-center">
          <ClipboardList size={38} className="mx-auto text-gray-300" />
          <p className="mt-3 font-medium text-gray-700">
            No attendance summary available
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Attendance data will appear here when records are available.
          </p>
        </div>
      ) : (
        <>
          {/* Overview Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <SummaryCard
              title="Total Records"
              value={totals.total}
              icon={ClipboardList}
              color="blue"
            />

            <SummaryCard
              title="Present"
              value={totals.present}
              icon={CheckCircle2}
              color="green"
            />

            <SummaryCard
              title="Absent"
              value={totals.absent}
              icon={XCircle}
              color="red"
            />

            <SummaryCard
              title="Late"
              value={totals.late}
              icon={Clock}
              color="yellow"
            />

            <SummaryCard
              title="Leave"
              value={totals.leave}
              icon={CalendarOff}
              color="purple"
            />
          </div>

          {/* Overall Attendance */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-white p-6 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-gray-900">
                    Overall Attendance Rate
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Based on present and late records.
                  </p>
                </div>

                <TrendingUp size={21} className="text-green-600" />
              </div>

              <div className="mt-7 flex items-center gap-6">
                <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-full border-[12px] border-blue-100">
                  <span className="text-3xl font-bold text-blue-600">
                    {totals.percentage}%
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-4">
                  <div>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-gray-600">Attended</span>
                      <strong className="text-gray-900">
                        {totals.attended}
                      </strong>
                    </div>
                    <ProgressBar
                      value={
                        totals.total
                          ? (totals.attended / totals.total) * 100
                          : 0
                      }
                      color="bg-green-500"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-gray-600">Absent</span>
                      <strong className="text-gray-900">{totals.absent}</strong>
                    </div>
                    <ProgressBar
                      value={
                        totals.total ? (totals.absent / totals.total) * 100 : 0
                      }
                      color="bg-red-500"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-gray-600">Leave</span>
                      <strong className="text-gray-900">{totals.leave}</strong>
                    </div>
                    <ProgressBar
                      value={
                        totals.total ? (totals.leave / totals.total) * 100 : 0
                      }
                      color="bg-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <h2 className="font-semibold text-gray-900">
                Attendance Breakdown
              </h2>

              <div className="mt-5 space-y-4">
                {[
                  ["PRESENT", totals.present],
                  ["ABSENT", totals.absent],
                  ["LATE", totals.late],
                  ["LEAVE", totals.leave],
                ].map(([key, value]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${COLORS[key].bar}`}
                      />
                      <span className="text-sm text-gray-600">
                        {key.charAt(0) + key.slice(1).toLowerCase()}
                      </span>
                    </div>

                    <span className="text-sm font-semibold text-gray-900">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Batch-wise Performance */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-5 py-4">
              <h2 className="font-semibold text-gray-900">
                Batch-wise Attendance
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Compare attendance percentages across batches.
              </p>
            </div>

            {batchSummaries.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-500">
                Batch-wise summary is not available.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-5 py-4 font-medium">Batch</th>
                      <th className="px-5 py-4 font-medium">Total</th>
                      <th className="px-5 py-4 font-medium">Present</th>
                      <th className="px-5 py-4 font-medium">Absent</th>
                      <th className="px-5 py-4 font-medium">Attendance %</th>
                    </tr>
                  </thead>

                  <tbody>
                    {batchSummaries.map((item, index) => {
                      const total = Number(
                        item.total ?? item.totalRecords ?? 0,
                      );
                      const present = Number(item.present ?? 0);
                      const absent = Number(item.absent ?? 0);
                      const late = Number(item.late ?? 0);

                      const percentage =
                        Number(item.percentage ?? item.attendancePercentage) ||
                        (total
                          ? Math.round(((present + late) / total) * 100)
                          : 0);

                      return (
                        <tr
                          key={item.batchId || item.id || index}
                          className="border-t border-gray-100"
                        >
                          <td className="px-5 py-4 font-medium text-gray-900">
                            {item.batch?.name ||
                              item.batchName ||
                              item.name ||
                              "—"}
                          </td>

                          <td className="px-5 py-4 text-gray-600">{total}</td>

                          <td className="px-5 py-4 text-green-700">
                            {present}
                          </td>

                          <td className="px-5 py-4 text-red-600">{absent}</td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-24">
                                <ProgressBar
                                  value={percentage}
                                  color="bg-blue-500"
                                />
                              </div>

                              <span className="font-semibold text-gray-900">
                                {percentage}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Daily Trend */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-5 py-4">
              <h2 className="font-semibold text-gray-900">
                Daily Attendance Trend
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Attendance records grouped by date.
              </p>
            </div>

            {dailySummaries.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-500">
                Daily trend data is not available.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-5 py-4 font-medium">Date</th>
                      <th className="px-5 py-4 font-medium">Present</th>
                      <th className="px-5 py-4 font-medium">Absent</th>
                      <th className="px-5 py-4 font-medium">Late</th>
                      <th className="px-5 py-4 font-medium">Leave</th>
                    </tr>
                  </thead>

                  <tbody>
                    {dailySummaries.map((item, index) => (
                      <tr
                        key={item.date || index}
                        className="border-t border-gray-100"
                      >
                        <td className="px-5 py-4 font-medium text-gray-900">
                          {formatDate(item.date)}
                        </td>

                        <td className="px-5 py-4 text-green-700">
                          {item.present ?? 0}
                        </td>

                        <td className="px-5 py-4 text-red-600">
                          {item.absent ?? 0}
                        </td>

                        <td className="px-5 py-4 text-yellow-700">
                          {item.late ?? 0}
                        </td>

                        <td className="px-5 py-4 text-blue-700">
                          {item.leave ?? 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Student-wise Performance */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-5 py-4">
              <h2 className="font-semibold text-gray-900">
                Student-wise Attendance
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Individual attendance performance.
              </p>
            </div>

            {studentSummaries.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-500">
                Student-wise summary is not available.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-5 py-4 font-medium">Student</th>
                      <th className="px-5 py-4 font-medium">Admission No.</th>
                      <th className="px-5 py-4 font-medium">Present</th>
                      <th className="px-5 py-4 font-medium">Absent</th>
                      <th className="px-5 py-4 font-medium">Attendance %</th>
                    </tr>
                  </thead>

                  <tbody>
                    {studentSummaries.map((item, index) => {
                      const total = Number(
                        item.total ?? item.totalRecords ?? 0,
                      );
                      const present = Number(item.present ?? 0);
                      const absent = Number(item.absent ?? 0);
                      const late = Number(item.late ?? 0);

                      const percentage =
                        Number(item.percentage ?? item.attendancePercentage) ||
                        (total
                          ? Math.round(((present + late) / total) * 100)
                          : 0);

                      return (
                        <tr
                          key={item.studentId || item.id || index}
                          className="border-t border-gray-100"
                        >
                          <td className="px-5 py-4 font-medium text-gray-900">
                            {item.student?.name ||
                              item.studentName ||
                              item.name ||
                              "—"}
                          </td>

                          <td className="px-5 py-4 text-gray-600">
                            {item.student?.admissionNumber ||
                              item.admissionNumber ||
                              "—"}
                          </td>

                          <td className="px-5 py-4 text-green-700">
                            {present}
                          </td>

                          <td className="px-5 py-4 text-red-600">{absent}</td>

                          <td className="px-5 py-4">
                            <span className="font-semibold text-gray-900">
                              {percentage}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
