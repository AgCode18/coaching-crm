import prisma from "../config/prisma.js";
import { ApiError } from "../lib/ApiError.js";

// --------------------------------------------------
// Common Helpers
// --------------------------------------------------

const getDateFilter = (dateFrom, dateTo, field = "createdAt") => {
  if (!dateFrom && !dateTo) return {};

  const filter = {};

  if (dateFrom) {
    const start = new Date(dateFrom);

    if (Number.isNaN(start.getTime())) {
      throw ApiError.badRequest("Invalid start date");
    }

    start.setHours(0, 0, 0, 0);
    filter.gte = start;
  }

  if (dateTo) {
    const end = new Date(dateTo);

    if (Number.isNaN(end.getTime())) {
      throw ApiError.badRequest("Invalid end date");
    }

    end.setHours(23, 59, 59, 999);
    filter.lte = end;
  }

  return {
    [field]: filter,
  };
};

const toNumber = (value) => Number(value || 0);

const getPagination = (query = {}) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

// --------------------------------------------------
// 1. Overall Institute Report
// --------------------------------------------------

export const getInstituteOverallReportService = async (
  instituteId,
  query = {},
) => {
  const dateFilter = getDateFilter(query.dateFrom, query.dateTo, "createdAt");

  const paymentDateFilter = getDateFilter(
    query.dateFrom,
    query.dateTo,
    "paidAt",
  );

  const expenseDateFilter = getDateFilter(
    query.dateFrom,
    query.dateTo,
    "expenseDate",
  );

  const [
    totalStudents,
    activeStudents,
    inactiveStudents,
    completedStudents,
    totalStaff,
    totalBatches,
    totalCourses,
    attendance,
    feeCollection,
    pendingFees,
    expenses,
  ] = await Promise.all([
    prisma.student.count({
      where: { instituteId, ...dateFilter },
    }),

    prisma.student.count({
      where: { instituteId, status: "ACTIVE", ...dateFilter },
    }),

    prisma.student.count({
      where: { instituteId, status: "INACTIVE", ...dateFilter },
    }),

    prisma.student.count({
      where: { instituteId, status: "COMPLETED", ...dateFilter },
    }),

    prisma.user.count({
      where: {
        instituteId,
        role: "STAFF",
        isActive: true,
      },
    }),

    prisma.batch.count({
      where: { instituteId, isActive: true },
    }),

    prisma.course.count({
      where: { instituteId, isActive: true },
    }),

    prisma.attendance.groupBy({
      by: ["status"],
      where: {
        instituteId,
        ...getDateFilter(query.dateFrom, query.dateTo, "date"),
      },
      _count: { id: true },
    }),

    prisma.feePayment.aggregate({
      where: {
        instituteId,
        status: "SUCCESS",
        ...paymentDateFilter,
      },
      _sum: { amount: true },
      _count: { id: true },
    }),

    prisma.studentFee.aggregate({
      where: {
        instituteId,
        status: { in: ["PENDING", "PARTIAL", "OVERDUE"] },
      },
      _sum: { pendingAmount: true },
      _count: { id: true },
    }),

    prisma.expense.aggregate({
      where: {
        instituteId,
        ...expenseDateFilter,
      },
      _sum: { amount: true },
      _count: { id: true },
    }),
  ]);

  const attendanceSummary = {
    PRESENT: 0,
    ABSENT: 0,
    LATE: 0,
    LEAVE: 0,
  };

  attendance.forEach((item) => {
    attendanceSummary[item.status] = item._count.id;
  });

  const totalCollected = toNumber(feeCollection._sum.amount);
  const totalExpenses = toNumber(expenses._sum.amount);

  return {
    students: {
      total: totalStudents,
      active: activeStudents,
      inactive: inactiveStudents,
      completed: completedStudents,
    },

    staff: {
      total: totalStaff,
    },

    academics: {
      activeCourses: totalCourses,
      activeBatches: totalBatches,
    },

    attendance: attendanceSummary,

    fees: {
      totalCollected,
      successfulTransactions: feeCollection._count.id,
      pendingAmount: toNumber(pendingFees._sum.pendingAmount),
      pendingRecords: pendingFees._count.id,
    },

    expenses: {
      totalAmount: totalExpenses,
      totalTransactions: expenses._count.id,
    },

    financials: {
      totalIncome: totalCollected,
      totalExpenses,
      netBalance: Number((totalCollected - totalExpenses).toFixed(2)),
    },
  };
};

// --------------------------------------------------
// 2. Student Report
// --------------------------------------------------

export const getInstituteStudentReportService = async (
  instituteId,
  query = {},
) => {
  const { page, limit, skip } = getPagination(query);

  const where = {
    instituteId,
    ...getDateFilter(query.dateFrom, query.dateTo),
  };

  if (query.status) {
    where.status = query.status;
  }

  if (query.courseId) {
    where.courseId = Number(query.courseId);
  }

  if (query.batchId) {
    where.batchId = Number(query.batchId);
  }

  if (query.search?.trim()) {
    const search = query.search.trim();

    where.OR = [
      { name: { contains: search } },
      { admissionNumber: { contains: search } },
      { phone: { contains: search } },
    ];
  }

  const [students, total, statusSummary] = await Promise.all([
    prisma.student.findMany({
      where,
      include: {
        course: {
          select: {
            id: true,
            name: true,
          },
        },
        batch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),

    prisma.student.count({ where }),

    prisma.student.groupBy({
      by: ["status"],
      where: { instituteId },
      _count: { id: true },
    }),
  ]);

  return {
    students,
    summary: statusSummary.map((item) => ({
      status: item.status,
      count: item._count.id,
    })),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// --------------------------------------------------
// 3. Attendance Report
// --------------------------------------------------

export const getInstituteAttendanceReportService = async (
  instituteId,
  query = {},
) => {
  const { page, limit, skip } = getPagination(query);

  const where = {
    instituteId,
    ...getDateFilter(query.dateFrom, query.dateTo, "date"),
  };

  if (query.status) {
    where.status = query.status;
  }

  if (query.batchId) {
    where.batchId = Number(query.batchId);
  }

  if (query.studentId) {
    where.studentId = Number(query.studentId);
  }

  const [records, total, summary] = await Promise.all([
    prisma.attendance.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            admissionNumber: true,
          },
        },
        batch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip,
      take: limit,
    }),

    prisma.attendance.count({ where }),

    prisma.attendance.groupBy({
      by: ["status"],
      where: {
        instituteId,
        ...getDateFilter(query.dateFrom, query.dateTo, "date"),
      },
      _count: { id: true },
    }),
  ]);

  return {
    records,
    summary: summary.map((item) => ({
      status: item.status,
      count: item._count.id,
    })),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// --------------------------------------------------
// 4. Fee Collection Report
// --------------------------------------------------

export const getInstituteFeeReportService = async (instituteId, query = {}) => {
  const { page, limit, skip } = getPagination(query);

  const paymentWhere = {
    instituteId,
    status: "SUCCESS",
    ...getDateFilter(query.dateFrom, query.dateTo, "paidAt"),
  };

  if (query.paymentMethod) {
    paymentWhere.paymentMethod = query.paymentMethod;
  }

  if (query.studentId) {
    paymentWhere.studentId = Number(query.studentId);
  }

  const feeWhere = {
    instituteId,
  };

  if (query.studentId) {
    feeWhere.studentId = Number(query.studentId);
  }

  const [payments, total, collection, pending, feeRecords] = await Promise.all([
    prisma.feePayment.findMany({
      where: paymentWhere,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            admissionNumber: true,
          },
        },
        studentFee: {
          select: {
            id: true,
            feeTitle: true,
            finalAmount: true,
          },
        },
      },
      orderBy: { paidAt: "desc" },
      skip,
      take: limit,
    }),

    prisma.feePayment.count({ where: paymentWhere }),

    prisma.feePayment.aggregate({
      where: paymentWhere,
      _sum: { amount: true },
      _count: { id: true },
    }),

    prisma.studentFee.aggregate({
      where: {
        ...feeWhere,
        status: { in: ["PENDING", "PARTIAL", "OVERDUE"] },
      },
      _sum: { pendingAmount: true },
      _count: { id: true },
    }),

    prisma.studentFee.aggregate({
      where: feeWhere,
      _sum: {
        totalAmount: true,
        discount: true,
        finalAmount: true,
      },
      _count: { id: true },
    }),
  ]);

  return {
    payments,
    summary: {
      totalFeeRecords: feeRecords._count.id,
      totalFees: toNumber(feeRecords._sum.finalAmount),
      totalDiscount: toNumber(feeRecords._sum.discount),
      totalCollected: toNumber(collection._sum.amount),
      successfulTransactions: collection._count.id,
      pendingAmount: toNumber(pending._sum.pendingAmount),
      pendingRecords: pending._count.id,
    },
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// --------------------------------------------------
// 5. Expense Report
// --------------------------------------------------

export const getInstituteExpenseReportService = async (
  instituteId,
  query = {},
) => {
  const { page, limit, skip } = getPagination(query);

  const where = {
    instituteId,
    ...getDateFilter(query.dateFrom, query.dateTo, "expenseDate"),
  };

  if (query.categoryId) {
    where.categoryId = Number(query.categoryId);
  }

  if (query.paymentMethod) {
    where.paymentMethod = query.paymentMethod;
  }

  const [expenses, total, aggregate, categoryWise] = await Promise.all([
    prisma.expense.findMany({
      where,
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { expenseDate: "desc" },
      skip,
      take: limit,
    }),

    prisma.expense.count({ where }),

    prisma.expense.aggregate({
      where,
      _sum: { amount: true },
      _count: { id: true },
    }),

    prisma.expense.groupBy({
      by: ["categoryId"],
      where,
      _sum: { amount: true },
      _count: { id: true },
    }),
  ]);

  const categories = await prisma.expenseCategory.findMany({
    where: {
      instituteId,
      id: {
        in: categoryWise.map((item) => item.categoryId),
      },
    },
    select: {
      id: true,
      name: true,
    },
  });

  const categoryMap = new Map(categories.map((item) => [item.id, item.name]));

  return {
    expenses,
    summary: {
      totalExpense: toNumber(aggregate._sum.amount),
      totalTransactions: aggregate._count.id,
      categoryWise: categoryWise.map((item) => ({
        categoryId: item.categoryId,
        categoryName: categoryMap.get(item.categoryId) || "Unknown",
        amount: toNumber(item._sum.amount),
        transactions: item._count.id,
      })),
    },
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// --------------------------------------------------
// 6. Monthly Financial Report
// --------------------------------------------------

export const getInstituteMonthlyFinancialReportService = async (
  instituteId,
  query = {},
) => {
  const year = Number(query.year) || new Date().getFullYear();

  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw ApiError.badRequest("Invalid report year");
  }

  const startDate = new Date(year, 0, 1);
  const endDate = new Date(year + 1, 0, 1);

  const [payments, expenses] = await Promise.all([
    prisma.feePayment.findMany({
      where: {
        instituteId,
        status: "SUCCESS",
        paidAt: {
          gte: startDate,
          lt: endDate,
        },
      },
      select: {
        amount: true,
        paidAt: true,
      },
    }),

    prisma.expense.findMany({
      where: {
        instituteId,
        expenseDate: {
          gte: startDate,
          lt: endDate,
        },
      },
      select: {
        amount: true,
        expenseDate: true,
      },
    }),
  ]);

  const monthlyData = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    monthName: new Date(year, index).toLocaleString("en-IN", {
      month: "short",
    }),
    income: 0,
    expenses: 0,
    profit: 0,
  }));

  payments.forEach((payment) => {
    const month = new Date(payment.paidAt).getMonth();
    monthlyData[month].income += toNumber(payment.amount);
  });

  expenses.forEach((expense) => {
    const month = new Date(expense.expenseDate).getMonth();
    monthlyData[month].expenses += toNumber(expense.amount);
  });

  monthlyData.forEach((item) => {
    item.income = Number(item.income.toFixed(2));
    item.expenses = Number(item.expenses.toFixed(2));
    item.profit = Number((item.income - item.expenses).toFixed(2));
  });

  const totalIncome = monthlyData.reduce((sum, item) => sum + item.income, 0);

  const totalExpenses = monthlyData.reduce(
    (sum, item) => sum + item.expenses,
    0,
  );

  return {
    year,
    monthlyData,
    summary: {
      totalIncome: Number(totalIncome.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      netProfit: Number((totalIncome - totalExpenses).toFixed(2)),
    },
  };
};
