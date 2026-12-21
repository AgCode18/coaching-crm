import prisma from "../config/prisma.js";
import ApiError from "../lib/ApiError.js";

// --------------------------------------------------
// Common Helpers
// --------------------------------------------------

const validateId = (value, field = "ID") => {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    throw ApiError.badRequest(`Invalid ${field}`);
  }

  return id;
};

const getDateFilter = (
  dateFrom,
  dateTo,
  field = "createdAt"
) => {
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

  if (
    filter.gte &&
    filter.lte &&
    filter.gte > filter.lte
  ) {
    throw ApiError.badRequest(
      "Start date cannot be after end date"
    );
  }

  return {
    [field]: filter,
  };
};

const getPagination = (query = {}) => {
  const page = Math.max(
    parseInt(query.page, 10) || 1,
    1
  );

  const limit = Math.min(
    Math.max(parseInt(query.limit, 10) || 10, 1),
    100
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

const emptyPagination = (query = {}) => {
  const { page, limit } = getPagination(query);

  return {
    total: 0,
    page,
    limit,
    totalPages: 0,
  };
};

// --------------------------------------------------
// Verify Institute
// --------------------------------------------------

const verifyInstitute = async (instituteId) => {
  const id = validateId(instituteId, "institute ID");

  const institute = await prisma.institute.findUnique({
    where: {
      id,
    },

    select: {
      id: true,
      name: true,
      status: true,
    },
  });

  if (!institute) {
    throw ApiError.notFound("Institute not found");
  }

  return institute;
};

// --------------------------------------------------
// 1. Overall Institute Report
// --------------------------------------------------

export const getInstituteOverallReportService = async (
  instituteId,
  query = {}
) => {
  const institute = await verifyInstitute(instituteId);

  // Validate requested date range
  getDateFilter(query.dateFrom, query.dateTo);

  const id = institute.id;

  // Fetch actual data from available Prisma models
  const [
    totalStaff,
    totalUsers,
    activeUsers,
    inactiveUsers,
    totalOwners,
    totalAdmins,
  ] = await Promise.all([
    prisma.user.count({
      where: {
        instituteId: id,
        role: "STAFF",
        isActive: true,
      },
    }),

    prisma.user.count({
      where: {
        instituteId: id,
      },
    }),

    prisma.user.count({
      where: {
        instituteId: id,
        isActive: true,
      },
    }),

    prisma.user.count({
      where: {
        instituteId: id,
        isActive: false,
      },
    }),

    prisma.user.count({
      where: {
        instituteId: id,
        role: "OWNER",
        isActive: true,
      },
    }),

    prisma.user.count({
      where: {
        instituteId: id,
        role: "ADMIN",
        isActive: true,
      },
    }),
  ]);

  return {
    institute: {
      id: institute.id,
      name: institute.name,
      status: institute.status,
    },

    students: {
      total: 0,
      active: 0,
      inactive: 0,
      completed: 0,
      available: false,
    },

    staff: {
      total: totalStaff,
      available: true,
    },

    users: {
      total: totalUsers,
      active: activeUsers,
      inactive: inactiveUsers,
      owners: totalOwners,
      admins: totalAdmins,
      staff: totalStaff,
    },

    academics: {
      activeCourses: 0,
      activeBatches: 0,
      available: false,
    },

    attendance: {
      PRESENT: 0,
      ABSENT: 0,
      LATE: 0,
      LEAVE: 0,
      available: false,
    },

    fees: {
      totalCollected: 0,
      successfulTransactions: 0,
      pendingAmount: 0,
      pendingRecords: 0,
      available: false,
    },

    expenses: {
      totalAmount: 0,
      totalTransactions: 0,
      available: false,
    },

    financials: {
      totalIncome: 0,
      totalExpenses: 0,
      netBalance: 0,
      available: false,
    },

    availability: {
      students: false,
      staff: true,
      users: true,
      courses: false,
      batches: false,
      attendance: false,
      fees: false,
      expenses: false,
      financials: false,
    },

    dateRange: {
      dateFrom: query.dateFrom || null,
      dateTo: query.dateTo || null,
    },

    message:
      "Academic and financial report models are not configured.",
  };
};

// --------------------------------------------------
// 2. Student Report
// --------------------------------------------------

export const getInstituteStudentReportService = async (
  instituteId,
  query = {}
) => {
  await verifyInstitute(instituteId);

  getDateFilter(query.dateFrom, query.dateTo);

  return {
    students: [],

    summary: [],

    pagination: emptyPagination(query),

    available: false,

    message:
      "Student management is not configured in the current database schema.",
  };
};

// --------------------------------------------------
// 3. Attendance Report
// --------------------------------------------------

export const getInstituteAttendanceReportService = async (
  instituteId,
  query = {}
) => {
  await verifyInstitute(instituteId);

  getDateFilter(
    query.dateFrom,
    query.dateTo,
    "date"
  );

  return {
    records: [],

    summary: [],

    pagination: emptyPagination(query),

    available: false,

    message:
      "Attendance management is not configured in the current database schema.",
  };
};

// --------------------------------------------------
// 4. Fee Collection Report
// --------------------------------------------------

export const getInstituteFeeReportService = async (
  instituteId,
  query = {}
) => {
  await verifyInstitute(instituteId);

  getDateFilter(
    query.dateFrom,
    query.dateTo,
    "paidAt"
  );

  return {
    payments: [],

    summary: {
      totalFeeRecords: 0,
      totalFees: 0,
      totalDiscount: 0,
      totalCollected: 0,
      successfulTransactions: 0,
      pendingAmount: 0,
      pendingRecords: 0,
    },

    pagination: emptyPagination(query),

    available: false,

    message:
      "Student fee management is not configured in the current database schema.",
  };
};

// --------------------------------------------------
// 5. Expense Report
// --------------------------------------------------

export const getInstituteExpenseReportService = async (
  instituteId,
  query = {}
) => {
  await verifyInstitute(instituteId);

  getDateFilter(
    query.dateFrom,
    query.dateTo,
    "expenseDate"
  );

  return {
    expenses: [],

    summary: {
      totalExpense: 0,
      totalTransactions: 0,
      categoryWise: [],
    },

    pagination: emptyPagination(query),

    available: false,

    message:
      "Expense management is not configured in the current database schema.",
  };
};

// --------------------------------------------------
// 6. Monthly Financial Report
// --------------------------------------------------

export const getInstituteMonthlyFinancialReportService =
  async (instituteId, query = {}) => {
    await verifyInstitute(instituteId);

    const year =
      query.year !== undefined
        ? Number(query.year)
        : new Date().getFullYear();

    if (
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100
    ) {
      throw ApiError.badRequest("Invalid report year");
    }

    const monthlyData = Array.from(
      { length: 12 },
      (_, index) => ({
        month: index + 1,

        monthName: new Date(
          year,
          index,
          1
        ).toLocaleString("en-IN", {
          month: "short",
        }),

        income: 0,
        expenses: 0,
        profit: 0,
      })
    );

    return {
      year,

      monthlyData,

      summary: {
        totalIncome: 0,
        totalExpenses: 0,
        netProfit: 0,
      },

      available: false,

      message:
        "Monthly financial reports are not configured in the current database schema.",
    };
  };