"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Users,
  Layers,
  CheckCircle2,
  Clock,
  CalendarOff,
  XCircle,
  RefreshCw,
  ArrowRight,
  AlertCircle,
  BookOpen,
  ClipboardCheck,
  IndianRupee,
  BarChart3,
  Bell,
  ChevronRight,
  Check,
  TrendingUp,
} from "lucide-react";

import instituteAttendanceService from "@/services/instituteAttendanceService";
import instituteBatchService from "@/services/instituteBatchService";

/* ----------------------------- Constants ----------------------------- */

const WEEKDAY_FULL = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

const WEEKDAY_SHORT = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

const BREAKDOWN = [
  {
    key: "PRESENT",
    label: "Present",
    color: "bg-emerald-500",
    text: "text-emerald-600",
  },
  { key: "LATE", label: "Late", color: "bg-amber-400", text: "text-amber-600" },
  { key: "LEAVE", label: "Leave", color: "bg-sky-500", text: "text-sky-600" },
  { key: "ABSENT", label: "Absent", color: "bg-rose-500", text: "text-rose-600" },
];

const QUICK_ACTIONS = [
  {
    label: "Mark Attendance",
    desc: "Daily student register",
    href: "/institute/attendance",
    icon: ClipboardCheck,
    color: "from-indigo-500 to-blue-600",
  },
  {
    label: "Students",
    desc: "Manage enrolled learners",
    href: "/institute/students",
    icon: Users,
    color: "from-emerald-500 to-green-600",
  },
  {
    label: "Batches",
    desc: "Schedule & timings",
    href: "/institute/batches",
    icon: Layers,
    color: "from-violet-500 to-purple-600",
  },
  {
    label: "Fees",
    desc: "Fee structure & payments",
    href: "/institute/fees",
    icon: IndianRupee,
    color: "from-amber-500 to-orange-600",
  },
  {
    label: "Reports",
    desc: "Insights & analytics",
    href: "/institute/reports",
    icon: BarChart3,
    color: "from-sky-500 to-blue-600",
  },
  {
    label: "Notifications",
    desc: "Announcements & alerts",
    href: "/institute/notifications",
    icon: Bell,
    color: "from-rose-500 to-pink-600",
  },
];

/* ----------------------------- Helpers ----------------------------- */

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

function extractRecords(response) {
  const data = extractData(response);
  if (Array.isArray(data)) return data;
  return (
    data?.records || data?.attendance || data?.students || data?.items || []
  );
}

function formatDate(date) {
  return date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getStartTime(batch) {
  return (
    batch?.startTime ||
    batch?.start_time ||
    batch?.schedule?.startTime ||
    batch?.schedule?.start_time ||
    ""
  );
}

function getEndTime(batch) {
  return (
    batch?.endTime ||
    batch?.end_time ||
    batch?.schedule?.endTime ||
    batch?.schedule?.end_time ||
    ""
  );
}

function getCourseName(batch) {
  if (typeof batch?.course === "string") return batch.course;
  return batch?.course?.name || batch?.courseName || "";
}

function getStudentCount(batch) {
  const count =
    batch?._count?.students ??
    batch?.studentCount ??
    batch?.studentsCount ??
    batch?.totalStudents;

  if (typeof count === "number") return count;
  if (Array.isArray(batch?.students)) return batch.students.length;
  return null;
}

function timeToMinutes(time) {
  if (!time) return Number.MAX_SAFE_INTEGER;
  const [hours, minutes] = String(time).split(":").map(Number);
  if (Number.isNaN(hours)) return Number.MAX_SAFE_INTEGER;
  return hours * 60 + (minutes || 0);
}

function formatTime(time) {
  if (!time) return "";
  const [hourStr, minuteStr] = String(time).split(":");
  let hour = Number(hourStr);
  const minute = minuteStr || "00";
  if (Number.isNaN(hour)) return String(time);

  const suffix = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${hour}:${minute} ${suffix}`;
}

function matchesDay(value, full, short) {
  const v = value.trim().toLowerCase();
  if (!v) return false;
  if (v === full || v === short) return true;
  if (v.length >= 3) {
    if (full.startsWith(v) || short.startsWith(v)) return true;
    if (v.startsWith(full) || v.startsWith(short)) return true;
  }
  return false;
}

function isBatchToday(batch, now = new Date()) {
  const dayIndex = now.getDay();
  const full = WEEKDAY_FULL[dayIndex];
  const short = WEEKDAY_SHORT[dayIndex];

  const raw =
    batch?.days ??
    batch?.daysOfWeek ??
    batch?.scheduleDays ??
    batch?.weekDays ??
    batch?.weekdays ??
    batch?.schedule?.days;

  if (Array.isArray(raw) && raw.length > 0) {
    return raw.some((day) => matchesDay(String(day), full, short));
  }

  if (typeof raw === "string" && raw.trim()) {
    const parts = raw.split(/[,\s/|-]+/).filter(Boolean);
    return parts.some((part) => matchesDay(part, full, short));
  }

  if (typeof batch?.[full] === "boolean") return batch[full];
  if (typeof batch?.[short] === "boolean") return batch[short];

  // Unknown schedule -> show as today's class
  return true;
}

function rateStyle(rate) {
  if (rate === null || rate === undefined) {
    return {
      label: "Not marked",
      cls: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }
  if (rate >= 75) {
    return {
      label: `${rate}%`,
      cls: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }
  if (rate >= 50) {
    return {
      label: `${rate}%`,
      cls: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }
  return {
    label: `${rate}%`,
    cls: "border-rose-200 bg-rose-50 text-rose-700",
  };
}

/* ----------------------------- Sub Components ----------------------------- */

function KpiCard({ title, value, sub, icon: Icon, gradient, loading }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {title}
          </p>

          {loading ? (
            <div className="mt-2 h-8 w-16 animate-pulse rounded-lg bg-slate-200/70" />
          ) : (
            <h3 className="mt-1.5 text-3xl font-extrabold tracking-tight text-slate-900">
              {value}
            </h3>
          )}

          {sub && <p className="mt-1 text-xs font-medium text-slate-500">{sub}</p>}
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

function RateRing({ value, size = 128, stroke = 10 }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeValue = value ?? 0;
  const offset = circumference - (safeValue / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="white"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold text-white">
          {value === null || value === undefined ? "—" : `${value}%`}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-100">
          Today
        </span>
      </div>
    </div>
  );
}

function Skeleton({ className = "" }) {
  return (
    <div className={`animate-pulse rounded-xl bg-slate-200/70 ${className}`} />
  );
}

/* ----------------------------- Page ----------------------------- */

export default function InstituteDashboardPage() {
  const [batches, setBatches] = useState([]);
  const [schedule, setSchedule] = useState([]);

  const [totals, setTotals] = useState({
    PRESENT: 0,
    ABSENT: 0,
    LATE: 0,
    LEAVE: 0,
    unmarked: 0,
  });
  const [studentsMarked, setStudentsMarked] = useState(0);
  const [totalStudents, setTotalStudents] = useState(null);
  const [attendanceRate, setAttendanceRate] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      /* 1. Load active batches */
      const response = await instituteBatchService.getBatches({
        page: 1,
        limit: 100,
        isActive: "true",
      });

      const data = extractData(response);
      const batchList = Array.isArray(data)
        ? data
        : data?.batches || data?.items || [];

      /* 2. Filter & sort today's classes */
      const now = new Date();
      const todays = batchList
        .filter((batch) => isBatchToday(batch, now))
        .sort(
          (a, b) =>
            timeToMinutes(getStartTime(a)) - timeToMinutes(getStartTime(b))
        );

      /* 3. Fetch today's attendance for today's classes (max 8 parallel) */
      const fetchable = todays.slice(0, 8);

      const results = await Promise.allSettled(
        fetchable.map((batch) =>
          instituteAttendanceService.getBatchAttendance(batch.id, getToday())
        )
      );

      const resultByBatch = new Map();
      fetchable.forEach((batch, index) => {
        resultByBatch.set(String(batch.id), results[index]);
      });

      const nextSchedule = todays.map((batch) => {
        const studentCount = getStudentCount(batch);
        const result = resultByBatch.get(String(batch.id));

        if (!result || result.status !== "fulfilled") {
          return { batch, studentCount, attendance: null };
        }

        const records = extractRecords(result.value);

        const counts = {
          PRESENT: 0,
          ABSENT: 0,
          LATE: 0,
          LEAVE: 0,
          unmarked: 0,
        };

        records.forEach((record) => {
          const status = String(record?.status || "").toUpperCase();
          if (counts[status] !== undefined) counts[status] += 1;
          else counts.unmarked += 1;
        });

        const total = records.length;
        const marked = total - counts.unmarked;
        const attended = counts.PRESENT + counts.LATE;
        const rate = marked > 0 ? Math.round((attended / marked) * 100) : null;

        return {
          batch,
          studentCount: studentCount ?? total,
          attendance: { total, marked, rate, counts },
        };
      });

      /* 4. Aggregate totals */
      const nextTotals = {
        PRESENT: 0,
        ABSENT: 0,
        LATE: 0,
        LEAVE: 0,
        unmarked: 0,
      };

      let nextStudentsMarked = 0;

      nextSchedule.forEach((item) => {
        if (!item.attendance) return;

        nextStudentsMarked += item.attendance.marked;

        Object.keys(nextTotals).forEach((key) => {
          nextTotals[key] += item.attendance.counts[key] || 0;
        });
      });

      const allMarked =
        nextTotals.PRESENT +
        nextTotals.ABSENT +
        nextTotals.LATE +
        nextTotals.LEAVE +
        nextTotals.unmarked;

      const attendedAll = nextTotals.PRESENT + nextTotals.LATE;
      const nextRate =
        allMarked > 0 ? Math.round((attendedAll / allMarked) * 100) : null;

      /* 5. Total students across active batches (best effort) */
      let studentsSum = 0;
      let hasStudentCounts = false;

      batchList.forEach((batch) => {
        const count = getStudentCount(batch);
        if (typeof count === "number") {
          hasStudentCounts = true;
          studentsSum += count;
        }
      });

      setBatches(batchList);
      setSchedule(nextSchedule);
      setTotals(nextTotals);
      setStudentsMarked(nextStudentsMarked);
      setAttendanceRate(nextRate);
      setTotalStudents(hasStudentCounts ? studentsSum : null);
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err?.response?.data?.message || "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const markedTotal = useMemo(
    () =>
      totals.PRESENT + totals.ABSENT + totals.LATE + totals.LEAVE + totals.unmarked,
    [totals]
  );

  const needsAttention = useMemo(
    () =>
      schedule.filter((item) => {
        const rate = item.attendance?.rate;
        const marked = item.attendance?.marked ?? 0;
        return !item.attendance || marked === 0 || rate === null || rate < 75;
      }),
    [schedule]
  );

  return (
    <div className="space-y-6 pb-10">
      {/* ---------------- Hero Banner ---------------- */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-6 text-white shadow-xl shadow-indigo-200 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-violet-400/20 blur-2xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-8">
          <div className="min-w-0 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <Sparkles size={13} />
              {formatDate(new Date())}
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {getGreeting()}, Admin 👋
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-indigo-100">
              Here&apos;s your coaching institute at a glance — track today&apos;s
              classes, mark attendance and keep your batches on schedule.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/institute/attendance"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-md transition hover:bg-indigo-50"
              >
                <ClipboardCheck size={17} />
                Mark Attendance
              </Link>

              <Link
                href="/institute/reports"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                View Reports
                <ArrowRight size={16} />
              </Link>
            </div>

            {lastUpdated && (
              <p className="mt-4 text-[11px] font-medium text-indigo-200">
                Last updated at{" "}
                {lastUpdated.toLocaleTimeString("en-IN", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </p>
            )}
          </div>

          <div className="flex flex-col items-center gap-3">
            <RateRing value={loading ? null : attendanceRate} />

            <button
              type="button"
              onClick={() => loadDashboard(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/25 disabled:opacity-60"
            >
              <RefreshCw
                size={13}
                className={refreshing ? "animate-spin" : ""}
              />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
      </div>

      {/* ---------------- Error ---------------- */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <span className="flex items-center gap-2">
            <AlertCircle size={18} />
            {error}
          </span>
          <button
            type="button"
            onClick={() => loadDashboard(true)}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
          >
            Try Again
          </button>
        </div>
      )}

      {/* ---------------- KPI Cards ---------------- */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Active Batches"
          value={batches.length}
          sub="Currently running"
          icon={Layers}
          gradient="from-indigo-500 to-blue-600"
          loading={loading}
        />

        <KpiCard
          title="Today's Classes"
          value={schedule.length}
          sub="Scheduled for today"
          icon={Clock}
          gradient="from-violet-500 to-purple-600"
          loading={loading}
        />

        <KpiCard
          title="Students Marked"
          value={studentsMarked}
          sub="Attendance entries today"
          icon={CheckCircle2}
          gradient="from-emerald-500 to-green-600"
          loading={loading}
        />

        <KpiCard
          title="Total Students"
          value={totalStudents ?? "—"}
          sub="Across active batches"
          icon={Users}
          gradient="from-amber-500 to-orange-600"
          loading={loading}
        />
      </div>

      {/* ---------------- Schedule + Snapshot ---------------- */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Today's Schedule */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Today&apos;s Schedule
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Classes planned for {formatDate(new Date())}
              </p>
            </div>

            <Link
              href="/institute/batches"
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700"
            >
              All Batches
              <ChevronRight size={14} />
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <>
                <Skeleton className="h-[76px] w-full" />
                <Skeleton className="h-[76px] w-full" />
                <Skeleton className="h-[76px] w-full" />
              </>
            ) : schedule.length === 0 ? (
              <div className="py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <CalendarOff size={26} />
                </div>
                <p className="mt-3 font-bold text-slate-800">
                  No classes today
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Enjoy the break — or create a new batch to get started.
                </p>
              </div>
            ) : (
              schedule.map(({ batch, studentCount, attendance }) => {
                const start = getStartTime(batch);
                const end = getEndTime(batch);
                const courseName = getCourseName(batch);
                const rate = attendance?.rate ?? null;
                const marked = (attendance?.marked ?? 0) > 0;
                const info = rateStyle(rate);

                return (
                  <div
                    key={batch.id}
                    className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50/50 p-4 transition hover:border-indigo-200 hover:bg-indigo-50/30 sm:flex-nowrap"
                  >
                    <div className="flex min-w-[88px] shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
                      <span className="text-xs font-extrabold text-slate-900">
                        {formatTime(start) || "Anytime"}
                      </span>
                      {end && (
                        <span className="mt-0.5 text-[10px] font-semibold text-slate-400">
                          to {formatTime(end)}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-slate-900">
                        {batch.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        {courseName && (
                          <span className="inline-flex items-center gap-1">
                            <BookOpen size={12} className="text-indigo-500" />
                            {courseName}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Users size={12} className="text-indigo-500" />
                          {studentCount ?? "—"} students
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {marked ? (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${info.cls}`}
                        >
                          <CheckCircle2 size={13} />
                          {info.label} attended
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700">
                          <AlertCircle size={13} />
                          Not marked
                        </span>
                      )}

                      <Link
                        href="/institute/attendance"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-indigo-300 hover:text-indigo-600"
                        aria-label={`Open attendance for ${batch.name}`}
                      >
                        <ChevronRight size={17} />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Today's Snapshot */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Today&apos;s Snapshot
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Status breakdown of marked classes
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <TrendingUp size={18} />
            </div>
          </div>

          {loading ? (
            <div className="mt-6 space-y-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-4/6" />
              <Skeleton className="h-4 w-3/6" />
            </div>
          ) : markedTotal === 0 ? (
            <div className="mt-6 rounded-xl bg-slate-50 p-4 text-center">
              <p className="text-sm font-bold text-slate-700">
                No attendance recorded yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Mark today&apos;s attendance to see the breakdown here.
              </p>
              <Link
                href="/institute/attendance"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                <ClipboardCheck size={14} />
                Mark Attendance
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-5 space-y-4">
                {BREAKDOWN.map((item) => {
                  const count = totals[item.key];
                  const percent =
                    markedTotal > 0
                      ? Math.round((count / markedTotal) * 100)
                      : 0;

                  return (
                    <div key={item.key}>
                      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                        <span className="flex items-center gap-2 text-slate-600">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${item.color}`}
                          />
                          {item.label}
                        </span>
                        <span className={item.text}>
                          {count}{" "}
                          <span className="font-medium text-slate-400">
                            ({percent}%)
                          </span>
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${item.color} transition-all duration-500`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                <span className="font-bold text-slate-700">{markedTotal}</span>{" "}
                attendance entries recorded today
                {totals.unmarked > 0 && (
                  <>
                    {" "}
                    ·{" "}
                    <span className="font-bold text-amber-600">
                      {totals.unmarked} unmarked
                    </span>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ---------------- Needs Attention + Quick Actions ---------------- */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Needs Attention */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Needs Attention
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Batches with unmarked or low attendance today
              </p>
            </div>

            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
              {needsAttention.length} pending
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {loading ? (
              <>
                <Skeleton className="h-[60px] w-full" />
                <Skeleton className="h-[60px] w-full" />
              </>
            ) : needsAttention.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white">
                  <Check size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold text-emerald-800">
                    All caught up! 🎉
                  </p>
                  <p className="text-xs text-emerald-700/80">
                    Every class today is marked with healthy attendance.
                  </p>
                </div>
              </div>
            ) : (
              needsAttention.map(({ batch, attendance }) => {
                const rate = attendance?.rate;
                const reason =
                  !attendance || (attendance.marked ?? 0) === 0
                    ? "Attendance not marked yet"
                    : rate === null
                      ? "No attendance data"
                      : `Low attendance (${rate}%)`;

                return (
                  <div
                    key={batch.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {batch.name}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-amber-600">
                        {reason}
                      </p>
                    </div>

                    <Link
                      href="/institute/attendance"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
                    >
                      Mark Now
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Quick Actions</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Jump to your most-used modules
          </p>

          <div className="mt-4 space-y-1.5">
            {QUICK_ACTIONS.map(({ label, desc, href, icon: Icon, color }) => (
              <Link
                key={href}
                href={href}
                className="group flex items-center gap-3 rounded-xl border border-transparent p-2.5 transition hover:border-slate-200 hover:bg-slate-50"
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white shadow-sm`}
                >
                  <Icon size={18} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-800">
                    {label}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {desc}
                  </span>
                </span>

                <ChevronRight
                  size={16}
                  className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500"
                />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}