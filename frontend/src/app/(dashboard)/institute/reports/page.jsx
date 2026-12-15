"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Users,
  IndianRupee,
  Wallet,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  GraduationCap,
  ClipboardCheck,
  Receipt,
  RefreshCw,
  Filter,
  Download,
  AlertCircle,
  BookOpen,
  CreditCard,
  PieChart,
  Activity,
} from "lucide-react";

import instituteReportService from "@/services/instituteReportService";

const unwrap = (response) => response?.data ?? response ?? {};

const formatCurrency = (amount = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatNumber = (number = 0) =>
  Number(number || 0).toLocaleString("en-IN");

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Unable to load report data.";

const getArray = (data, ...keys) => {
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return Array.isArray(data) ? data : [];
};

const getValue = (data, ...keys) => {
  for (const key of keys) {
    if (data?.[key] !== undefined && data?.[key] !== null) {
      return data[key];
    }
  }

  return 0;
};

function SummaryCard({ title, value, subtitle, icon: Icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-purple-50 text-purple-600",
    red: "bg-red-50 text-red-600",
    indigo: "bg-indigo-50 text-indigo-600",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-gray-500">{title}</p>
          <h3 className="mt-2 text-xl font-bold text-gray-900">{value}</h3>
          {subtitle && <p className="mt-1 text-xs text-gray-500">{subtitle}</p>}
        </div>

        <div className={`rounded-xl p-3 ${colors[color]}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, subtitle, icon: Icon, children }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-4">
        <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
          <Icon size={19} />
        </div>
        <div>
          <h2 className="font-semibold text-gray-900">{title}</h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="p-5">{children}</div>
    </section>
  );
}

function SimpleBarChart({ data, labelKey, valueKey, color = "bg-blue-500" }) {
  const values = data.map((item) => Number(item[valueKey]) || 0);
  const maxValue = Math.max(...values, 1);

  if (!data.length) {
    return (
      <div className="py-10 text-center text-sm text-gray-400">
        No chart data available.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {data.map((item, index) => {
        const value = Number(item[valueKey]) || 0;
        const width = Math.max((value / maxValue) * 100, value > 0 ? 2 : 0);

        return (
          <div key={`${item[labelKey]}-${index}`}>
            <div className="mb-1.5 flex justify-between gap-3 text-sm">
              <span className="truncate text-gray-600">{item[labelKey]}</span>
              <span className="shrink-0 font-semibold text-gray-900">
                {formatCurrency(value)}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-gray-100">
              <div
                className={`h-full rounded-full ${color}`}
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function InstituteReportsPage() {
  const currentDate = new Date();

  const firstDay = `${currentDate.getFullYear()}-${String(
    currentDate.getMonth() + 1,
  ).padStart(2, "0")}-01`;

  const today = currentDate.toISOString().slice(0, 10);

  const [dateFrom, setDateFrom] = useState(firstDay);
  const [dateTo, setDateTo] = useState(today);

  const [overview, setOverview] = useState({});
  const [students, setStudents] = useState({});
  const [attendance, setAttendance] = useState({});
  const [fees, setFees] = useState({});
  const [expenses, setExpenses] = useState({});
  const [financial, setFinancial] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getParams = useCallback(
    () => ({
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    }),
    [dateFrom, dateTo],
  );

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = getParams();

      const [
        overviewResponse,
        studentResponse,
        attendanceResponse,
        feeResponse,
        expenseResponse,
        financialResponse,
      ] = await Promise.all([
        instituteReportService.getOverviewReport(params),
        instituteReportService.getStudentReport(params),
        instituteReportService.getAttendanceReport(params),
        instituteReportService.getFeeReport(params),
        instituteReportService.getExpenseReport(params),
        instituteReportService.getMonthlyFinancialReport(params),
      ]);

      const overviewData = unwrap(overviewResponse);
      const studentData = unwrap(studentResponse);
      const attendanceData = unwrap(attendanceResponse);
      const feeData = unwrap(feeResponse);
      const expenseData = unwrap(expenseResponse);
      const financialData = unwrap(financialResponse);

      setOverview(overviewData.report || overviewData.overview || overviewData);

      setStudents(studentData.report || studentData);

      setAttendance(attendanceData.report || attendanceData);

      setFees(feeData.report || feeData);

      setExpenses(expenseData.report || expenseData);

      setFinancial(financialData.report || financialData);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [getParams]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const studentStats = useMemo(
    () => ({
      total: getValue(students, "totalStudents", "total", "studentCount"),
      active: getValue(students, "activeStudents", "active"),
      inactive: getValue(students, "inactiveStudents", "inactive"),
      completed: getValue(students, "completedStudents", "completed"),
    }),
    [students],
  );

  const attendanceStats = useMemo(
    () => ({
      total: getValue(attendance, "totalRecords", "totalAttendance", "total"),
      present: getValue(attendance, "presentCount", "present"),
      absent: getValue(attendance, "absentCount", "absent"),
      late: getValue(attendance, "lateCount", "late"),
      percentage: getValue(
        attendance,
        "attendancePercentage",
        "percentage",
        "attendanceRate",
      ),
    }),
    [attendance],
  );

  const feeStats = useMemo(
    () => ({
      collected: getValue(
        fees,
        "totalCollected",
        "collectedAmount",
        "paidAmount",
      ),
      pending: getValue(fees, "totalPending", "pendingAmount"),
      total: getValue(fees, "totalFees", "totalAmount"),
      count: getValue(fees, "paymentCount", "totalPayments", "totalRecords"),
    }),
    [fees],
  );

  const expenseStats = useMemo(
    () => ({
      total: getValue(expenses, "totalExpenses", "totalAmount", "total"),
      count: getValue(expenses, "expenseCount", "totalRecords", "count"),
    }),
    [expenses],
  );

  const monthlyData = getArray(
    financial,
    "monthlyData",
    "monthlyFinancial",
    "months",
    "records",
  );

  const expenseCategories = getArray(
    expenses,
    "categoryBreakdown",
    "categories",
    "categorySummaries",
  );

  const batchSummaries = getArray(attendance, "batchSummaries", "batches");

  const courseSummaries = getArray(students, "courseSummaries", "courses");

  const monthlyChartData = monthlyData.map((item) => ({
    ...item,
    month:
      item.monthName || item.monthLabel || item.month || item.label || "Month",
    income: Number(
      item.income ??
        item.revenue ??
        item.feeCollection ??
        item.collectedAmount ??
        0,
    ),
    expense: Number(item.expense ?? item.expenses ?? item.expenseAmount ?? 0),
  }));

  const handleExport = (type, data) => {
    if (!data || (Array.isArray(data) && data.length === 0)) {
      setError("No data available to export.");
      return;
    }

    const rows = Array.isArray(data) ? data : [data];

    const columns = Array.from(
      new Set(rows.flatMap((row) => Object.keys(row))),
    );

    const escapeCSV = (value) => {
      const safeValue =
        value === null || value === undefined ? "" : String(value);

      return `"${safeValue.replace(/"/g, '""')}"`;
    };

    const csv = [
      columns.map(escapeCSV).join(","),
      ...rows.map((row) =>
        columns.map((column) => escapeCSV(row[column])).join(","),
      ),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `institute-${type}-report-${today}.csv`;
    anchor.click();

    URL.revokeObjectURL(url);
  };

  const totalIncome = getValue(
    financial,
    "totalIncome",
    "totalRevenue",
    "totalCollected",
    "income",
  );

  const totalExpense = getValue(
    financial,
    "totalExpenses",
    "totalExpense",
    "expense",
  );

  const netBalance = Number(totalIncome || 0) - Number(totalExpense || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Reports & Analytics
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Track institute performance, collections and expenses.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchReports}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh Reports
        </button>
      </div>

      {/* Date Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Filter size={18} className="text-gray-500" />
          <h2 className="font-semibold text-gray-800">Report Date Range</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">
              From Date
            </label>
            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) => setDateFrom(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-500">
              To Date
            </label>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => setDateTo(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={fetchReports}
              disabled={loading}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Apply Date Filter
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto"
          >
            ×
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[300px] items-center justify-center rounded-xl border border-gray-200 bg-white">
          <div className="text-center">
            <RefreshCw
              size={30}
              className="mx-auto mb-3 animate-spin text-blue-600"
            />
            <p className="text-sm text-gray-500">
              Generating institute reports...
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Financial Overview */}
          <div>
            <div className="mb-4 flex items-center gap-2">
              <BarChart3 size={20} className="text-gray-600" />
              <h2 className="font-semibold text-gray-900">
                Financial Overview
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard
                title="Fee Collection"
                value={formatCurrency(feeStats.collected)}
                subtitle="Successful collections"
                icon={IndianRupee}
                color="green"
              />

              <SummaryCard
                title="Pending Fees"
                value={formatCurrency(feeStats.pending)}
                subtitle="Outstanding student fees"
                icon={Wallet}
                color="orange"
              />

              <SummaryCard
                title="Total Expenses"
                value={formatCurrency(expenseStats.total)}
                subtitle={`${formatNumber(expenseStats.count)} expense records`}
                icon={TrendingDown}
                color="red"
              />

              <SummaryCard
                title="Net Balance"
                value={formatCurrency(netBalance)}
                subtitle="Collection minus expenses"
                icon={TrendingUp}
                color="blue"
              />
            </div>
          </div>

          {/* Student Analytics */}
          <div>
            <div className="mb-4 flex items-center gap-2">
              <GraduationCap size={20} className="text-gray-600" />
              <h2 className="font-semibold text-gray-900">Student Analytics</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard
                title="Total Students"
                value={formatNumber(studentStats.total)}
                icon={Users}
                color="blue"
              />

              <SummaryCard
                title="Active Students"
                value={formatNumber(studentStats.active)}
                icon={Activity}
                color="green"
              />

              <SummaryCard
                title="Inactive Students"
                value={formatNumber(studentStats.inactive)}
                icon={Users}
                color="orange"
              />

              <SummaryCard
                title="Completed Students"
                value={formatNumber(studentStats.completed)}
                icon={GraduationCap}
                color="purple"
              />
            </div>
          </div>

          {/* Attendance Analytics */}
          <div>
            <div className="mb-4 flex items-center gap-2">
              <ClipboardCheck size={20} className="text-gray-600" />
              <h2 className="font-semibold text-gray-900">
                Attendance Analytics
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryCard
                title="Attendance Rate"
                value={`${Number(attendanceStats.percentage || 0).toFixed(1)}%`}
                icon={PieChart}
                color="green"
              />

              <SummaryCard
                title="Present"
                value={formatNumber(attendanceStats.present)}
                icon={Users}
                color="blue"
              />

              <SummaryCard
                title="Absent"
                value={formatNumber(attendanceStats.absent)}
                icon={TrendingDown}
                color="red"
              />

              <SummaryCard
                title="Late"
                value={formatNumber(attendanceStats.late)}
                icon={CalendarDays}
                color="orange"
              />
            </div>
          </div>

          {/* Monthly Financial Chart */}
          <SectionCard
            title="Monthly Financial Performance"
            subtitle="Income and expense trends for the selected period"
            icon={BarChart3}
          >
            {monthlyChartData.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-400">
                No monthly financial data available.
              </p>
            ) : (
              <div className="space-y-5">
                {monthlyChartData.map((item, index) => {
                  const max = Math.max(item.income, item.expense, 1);

                  return (
                    <div key={`${item.month}-${index}`}>
                      <p className="mb-2 text-sm font-semibold text-gray-700">
                        {item.month}
                      </p>

                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <span className="w-20 shrink-0 text-xs text-gray-500">
                            Income
                          </span>
                          <div className="h-3 flex-1 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className="h-full rounded-full bg-green-500"
                              style={{
                                width: `${(item.income / max) * 100}%`,
                              }}
                            />
                          </div>
                          <span className="w-24 text-right text-xs font-medium text-gray-700">
                            {formatCurrency(item.income)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="w-20 shrink-0 text-xs text-gray-500">
                            Expenses
                          </span>
                          <div className="h-3 flex-1 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className="h-full rounded-full bg-red-500"
                              style={{
                                width: `${(item.expense / max) * 100}%`,
                              }}
                            />
                          </div>
                          <span className="w-24 text-right text-xs font-medium text-gray-700">
                            {formatCurrency(item.expense)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="flex flex-wrap gap-4 border-t border-gray-100 pt-4 text-xs text-gray-600">
                  <span className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-green-500" />
                    Income
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-red-500" />
                    Expenses
                  </span>
                </div>
              </div>
            )}
          </SectionCard>

          {/* Course and Batch Analytics */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionCard
              title="Course-wise Students"
              subtitle="Student distribution across courses"
              icon={BookOpen}
            >
              {courseSummaries.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  No course-wise data available.
                </p>
              ) : (
                <div className="space-y-4">
                  {courseSummaries.map((item, index) => (
                    <div
                      key={item.courseId || item.id || index}
                      className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3 last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-800">
                          {item.courseName || item.name || "Course"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {formatNumber(
                            item.studentCount ??
                              item.totalStudents ??
                              item.count ??
                              0,
                          )}{" "}
                          students
                        </p>
                      </div>

                      <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700">
                        {formatNumber(
                          item.studentCount ??
                            item.totalStudents ??
                            item.count ??
                            0,
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Batch-wise Attendance"
              subtitle="Attendance performance by batch"
              icon={ClipboardCheck}
            >
              {batchSummaries.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  No batch-wise attendance data available.
                </p>
              ) : (
                <div className="space-y-4">
                  {batchSummaries.map((item, index) => {
                    const rate = Number(
                      item.attendancePercentage ??
                        item.percentage ??
                        item.attendanceRate ??
                        0,
                    );

                    return (
                      <div key={item.batchId || item.id || index}>
                        <div className="mb-2 flex justify-between gap-3 text-sm">
                          <span className="font-medium text-gray-800">
                            {item.batchName || item.name || "Batch"}
                          </span>
                          <span className="font-semibold text-gray-700">
                            {rate.toFixed(1)}%
                          </span>
                        </div>

                        <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                          <div
                            className="h-full rounded-full bg-indigo-500"
                            style={{
                              width: `${Math.min(Math.max(rate, 0), 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </SectionCard>
          </div>

          {/* Expense Category Breakdown */}
          <SectionCard
            title="Expense Category Breakdown"
            subtitle="Expenses grouped by category"
            icon={Wallet}
          >
            {expenseCategories.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-400">
                No expense category data available.
              </p>
            ) : (
              <SimpleBarChart
                data={expenseCategories.map((item) => ({
                  ...item,
                  category:
                    item.categoryName ||
                    item.name ||
                    item.category?.name ||
                    "Other",
                  amount: Number(
                    item.totalAmount ?? item.amount ?? item.total ?? 0,
                  ),
                }))}
                labelKey="category"
                valueKey="amount"
                color="bg-orange-500"
              />
            )}
          </SectionCard>

          {/* Report Export */}
          <SectionCard
            title="Export Reports"
            subtitle="Download report data as CSV files"
            icon={Download}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[
                {
                  label: "Student Report",
                  icon: Users,
                  data: getArray(students, "students", "records", "items"),
                  type: "students",
                },
                {
                  label: "Attendance Report",
                  icon: ClipboardCheck,
                  data: getArray(attendance, "records", "attendance", "items"),
                  type: "attendance",
                },
                {
                  label: "Fee Report",
                  icon: IndianRupee,
                  data: getArray(fees, "payments", "records", "fees", "items"),
                  type: "fees",
                },
                {
                  label: "Expense Report",
                  icon: Wallet,
                  data: getArray(expenses, "expenses", "records", "items"),
                  type: "expenses",
                },
                {
                  label: "Financial Report",
                  icon: TrendingUp,
                  data: monthlyChartData,
                  type: "financial",
                },
                {
                  label: "Overview Report",
                  icon: BarChart3,
                  data: [overview],
                  type: "overview",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleExport(item.type, item.data)}
                    className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-gray-100 p-2 text-gray-600">
                        <Icon size={19} />
                      </div>
                      <span className="text-sm font-medium text-gray-800">
                        {item.label}
                      </span>
                    </div>

                    <Download size={17} className="text-gray-400" />
                  </button>
                );
              })}
            </div>
          </SectionCard>
        </>
      )}
    </div>
  );
}
