"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Search,
  RefreshCw,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  CalendarOff,
  Filter,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  RotateCcw,
} from "lucide-react";

import instituteAttendanceService from "@/services/instituteAttendanceService";
import instituteBatchService from "@/services/instituteBatchService";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "PRESENT", label: "Present" },
  { value: "ABSENT", label: "Absent" },
  { value: "LATE", label: "Late" },
  { value: "LEAVE", label: "Leave" },
];

const STATUS_STYLES = {
  PRESENT: "bg-green-50 text-green-700",
  ABSENT: "bg-red-50 text-red-700",
  LATE: "bg-yellow-50 text-yellow-700",
  LEAVE: "bg-blue-50 text-blue-700",
};

function extractData(response) {
  return response?.data ?? response;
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

function getStatusLabel(status) {
  return status ? status.charAt(0) + status.slice(1).toLowerCase() : "—";
}

function SummaryCard({ title, value, icon: Icon, color }) {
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
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

export default function AttendanceHistoryPage() {
  const [batches, setBatches] = useState([]);
  const [records, setRecords] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [batchId, setBatchId] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const fetchBatches = useCallback(async () => {
    try {
      setLoadingBatches(true);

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
    } finally {
      setLoadingBatches(false);
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: PAGE_SIZE,
        search: search.trim() || undefined,
        batchId: batchId || undefined,
        status: status || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      };

      const response =
        await instituteAttendanceService.getAttendanceHistory(params);

      const data = extractData(response);

      const history = Array.isArray(data)
        ? data
        : data?.records || data?.attendance || data?.items || [];

      setRecords(history);

      setPagination(
        data?.pagination || {
          page,
          limit: PAGE_SIZE,
          total: history.length,
          totalPages: 1,
        },
      );
    } catch (err) {
      setRecords([]);
      setError(
        err.response?.data?.message || "Unable to load attendance history.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, batchId, status, dateFrom, dateTo]);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const summary = useMemo(() => {
    return records.reduce(
      (result, record) => {
        result.total += 1;

        if (result[record.status] !== undefined) {
          result[record.status] += 1;
        }

        return result;
      },
      {
        total: 0,
        PRESENT: 0,
        ABSENT: 0,
        LATE: 0,
        LEAVE: 0,
      },
    );
  }, [records]);

  const handleReset = () => {
    setSearch("");
    setBatchId("");
    setStatus("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const hasFilters = search || batchId || status || dateFrom || dateTo;

  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);

  const totalRecords = Number(pagination.total) || 0;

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
              Attendance History
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              View and filter previously marked attendance records.
            </p>
          </div>

          <button
            onClick={fetchHistory}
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

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <SummaryCard
          title="Records"
          value={summary.total}
          icon={ClipboardList}
          color="blue"
        />

        <SummaryCard
          title="Present"
          value={summary.PRESENT}
          icon={CheckCircle2}
          color="green"
        />

        <SummaryCard
          title="Absent"
          value={summary.ABSENT}
          icon={XCircle}
          color="red"
        />

        <SummaryCard
          title="Late"
          value={summary.LATE}
          icon={Clock}
          color="yellow"
        />

        <SummaryCard
          title="Leave"
          value={summary.LEAVE}
          icon={CalendarOff}
          color="purple"
        />
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={18} className="text-gray-500" />
          <h2 className="font-semibold text-gray-900">Filters</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Search Student
            </label>

            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Name or admission number"
                className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Batch
            </label>

            <select
              value={batchId}
              onChange={(e) => {
                setBatchId(e.target.value);
                setPage(1);
              }}
              disabled={loadingBatches}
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
              Attendance Status
            </label>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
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
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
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
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={handleReset}
              disabled={!hasFilters}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw size={16} />
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">Attendance Records</h2>
            <p className="mt-1 text-xs text-gray-500">
              {totalRecords} total records
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Page {page} of {totalPages}
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
            <RefreshCw size={20} className="animate-spin" />
            Loading records...
          </div>
        ) : records.length === 0 ? (
          <div className="py-16 text-center">
            <CalendarDays size={38} className="mx-auto text-gray-300" />

            <p className="mt-3 font-medium text-gray-700">
              No attendance records found
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Try changing your filters or selecting another date range.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Student</th>
                  <th className="px-5 py-4 font-medium">Admission No.</th>
                  <th className="px-5 py-4 font-medium">Batch</th>
                  <th className="px-5 py-4 font-medium">Date</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium">Remarks</th>
                </tr>
              </thead>

              <tbody>
                {records.map((record) => {
                  const student = record.student || {};
                  const batch = record.batch || {};

                  return (
                    <tr
                      key={record.id}
                      className="border-t border-gray-100 hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900">
                          {student.name || record.studentName || "—"}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {student.phone || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {student.admissionNumber || "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {batch.name || record.batchName || "—"}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-gray-600">
                        {formatDate(record.date)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            STATUS_STYLES[record.status] ||
                            "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {getStatusLabel(record.status)}
                        </span>
                      </td>

                      <td className="max-w-48 px-5 py-4 text-gray-500">
                        <span className="line-clamp-2">
                          {record.remarks || "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-5 py-4">
          <p className="text-xs text-gray-500">
            Showing {records.length > 0 ? (page - 1) * PAGE_SIZE + 1 : 0} to{" "}
            {Math.min(page * PAGE_SIZE, totalRecords)} of {totalRecords} records
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              disabled={page <= 1 || loading}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft size={17} />
            </button>

            <span className="px-2 text-sm font-medium text-gray-700">
              {page} / {totalPages}
            </span>

            <button
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={page >= totalPages || loading}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
