import prisma from "../config/prisma.js";

const REPORT_TYPES = [
  "institutes",
  "subscriptions",
  "payments",
  "users",
  "audit-logs",
];

const parseDate = (value, endOfDay = false) => {
  if (!value) return undefined;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date filter.");
  }

  if (endOfDay) {
    date.setHours(23, 59, 59, 999);
  }

  return date;
};

const getDateRange = (query = {}) => {
  const from = parseDate(query.dateFrom);
  const to = parseDate(query.dateTo, true);

  if (from && to && from > to) {
    throw new Error("dateFrom cannot be later than dateTo.");
  }

  return {
    gte: from,
    lte: to,
  };
};

const addDateFilter = (where, field, range) => {
  if (range.gte || range.lte) {
    where[field] = {};

    if (range.gte) where[field].gte = range.gte;
    if (range.lte) where[field].lte = range.lte;
  }
};

const getPagination = (query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20),
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

const getPaginationResult = (total, page, limit) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
  hasNextPage: page * limit < total,
  hasPreviousPage: page > 1,
});

// Overall platform report
export const getPlatformOverviewReportService = async (query = {}) => {
  const range = getDateRange(query);

  const instituteWhere = {};
  const subscriptionWhere = {};
  const paymentWhere = {};

  addDateFilter(instituteWhere, "createdAt", range);
  addDateFilter(subscriptionWhere, "createdAt", range);
  addDateFilter(paymentWhere, "paidAt", range);

  const [
    totalInstitutes,
    activeInstitutes,
    inactiveInstitutes,
    suspendedInstitutes,
    totalSubscriptions,
    activeSubscriptions,
    trialSubscriptions,
    expiredSubscriptions,
    cancelledSubscriptions,
    paymentStats,
    revenue,
    totalUsers,
  ] = await Promise.all([
    prisma.institute.count({ where: instituteWhere }),

    prisma.institute.count({
      where: { ...instituteWhere, status: "ACTIVE" },
    }),

    prisma.institute.count({
      where: { ...instituteWhere, status: "INACTIVE" },
    }),

    prisma.institute.count({
      where: { ...instituteWhere, status: "SUSPENDED" },
    }),

    prisma.subscription.count({
      where: subscriptionWhere,
    }),

    prisma.subscription.count({
      where: { ...subscriptionWhere, status: "ACTIVE" },
    }),

    prisma.subscription.count({
      where: { ...subscriptionWhere, status: "TRIAL" },
    }),

    prisma.subscription.count({
      where: { ...subscriptionWhere, status: "EXPIRED" },
    }),

    prisma.subscription.count({
      where: { ...subscriptionWhere, status: "CANCELLED" },
    }),

    prisma.subscriptionPayment.groupBy({
      by: ["status"],
      where: paymentWhere,
      _count: { _all: true },
    }),

    prisma.subscriptionPayment.aggregate({
      where: {
        ...paymentWhere,
        status: "SUCCESS",
      },
      _sum: { amount: true },
      _count: { _all: true },
    }),

    prisma.user.count({
      where: {
        ...(range.gte || range.lte
          ? {
              createdAt: {
                ...(range.gte ? { gte: range.gte } : {}),
                ...(range.lte ? { lte: range.lte } : {}),
              },
            }
          : {}),
      },
    }),
  ]);

  const payments = {
    CREATED: 0,
    PENDING: 0,
    SUCCESS: 0,
    FAILED: 0,
    REFUNDED: 0,
  };

  paymentStats.forEach((item) => {
    payments[item.status] = item._count._all;
  });

  return {
    institutes: {
      total: totalInstitutes,
      active: activeInstitutes,
      inactive: inactiveInstitutes,
      suspended: suspendedInstitutes,
    },

    subscriptions: {
      total: totalSubscriptions,
      active: activeSubscriptions,
      trial: trialSubscriptions,
      expired: expiredSubscriptions,
      cancelled: cancelledSubscriptions,
    },

    payments,

    revenue: {
      total: Number(revenue._sum.amount || 0),
      successfulTransactions: revenue._count._all,
      currency: "INR",
    },

    users: {
      total: totalUsers,
    },

    filters: {
      dateFrom: range.gte || null,
      dateTo: range.lte || null,
    },
  };
};

// Institute report
export const getInstituteReportService = async (query = {}) => {
  const range = getDateRange(query);
  const { page, limit, skip } = getPagination(query);

  const where = {};

  if (query.status) {
    const statuses = ["ACTIVE", "INACTIVE", "SUSPENDED"];

    if (!statuses.includes(query.status)) {
      throw new Error("Invalid institute status.");
    }

    where.status = query.status;
  }

  if (query.search?.trim()) {
    const search = query.search.trim();

    where.OR = [
      { name: { contains: search } },
      { instituteCode: { contains: search } },
      { email: { contains: search } },
      { city: { contains: search } },
    ];
  }

  addDateFilter(where, "createdAt", range);

  const [institutes, total] = await Promise.all([
    prisma.institute.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        instituteCode: true,
        email: true,
        phone: true,
        city: true,
        state: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            users: true,
            subscriptions: true,
          },
        },
      },
    }),

    prisma.institute.count({ where }),
  ]);

  return {
    data: institutes,
    pagination: getPaginationResult(total, page, limit),
  };
};

// Subscription report
export const getSubscriptionReportService = async (query = {}) => {
  const range = getDateRange(query);
  const { page, limit, skip } = getPagination(query);

  const where = {};

  const statuses = ["TRIAL", "ACTIVE", "EXPIRED", "SUSPENDED", "CANCELLED"];

  if (query.status) {
    if (!statuses.includes(query.status)) {
      throw new Error("Invalid subscription status.");
    }

    where.status = query.status;
  }

  if (query.instituteId) {
    const instituteId = Number(query.instituteId);

    if (!Number.isInteger(instituteId) || instituteId <= 0) {
      throw new Error("Invalid institute ID.");
    }

    where.instituteId = instituteId;
  }

  addDateFilter(where, "createdAt", range);

  const [subscriptions, total] = await Promise.all([
    prisma.subscription.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        institute: {
          select: {
            id: true,
            name: true,
            instituteCode: true,
            email: true,
          },
        },
        plan: {
          select: {
            id: true,
            name: true,
            price: true,
            durationDays: true,
          },
        },
        _count: {
          select: {
            payments: true,
          },
        },
      },
    }),

    prisma.subscription.count({ where }),
  ]);

  return {
    data: subscriptions,
    pagination: getPaginationResult(total, page, limit),
  };
};

// Payment report
export const getPaymentReportService = async (query = {}) => {
  const range = getDateRange(query);
  const { page, limit, skip } = getPagination(query);

  const statuses = ["CREATED", "PENDING", "SUCCESS", "FAILED", "REFUNDED"];

  const where = {};

  if (query.status) {
    if (!statuses.includes(query.status)) {
      throw new Error("Invalid payment status.");
    }

    where.status = query.status;
  }

  if (query.instituteId) {
    const instituteId = Number(query.instituteId);

    if (!Number.isInteger(instituteId) || instituteId <= 0) {
      throw new Error("Invalid institute ID.");
    }

    where.instituteId = instituteId;
  }

  addDateFilter(where, "paidAt", range);

  const [payments, total, revenue] = await Promise.all([
    prisma.subscriptionPayment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        institute: {
          select: {
            id: true,
            name: true,
            instituteCode: true,
          },
        },
        subscription: {
          select: {
            id: true,
            status: true,
            plan: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    }),

    prisma.subscriptionPayment.count({ where }),

    prisma.subscriptionPayment.aggregate({
      where: {
        ...where,
        status: "SUCCESS",
      },
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);

  return {
    data: payments,
    summary: {
      successfulRevenue: Number(revenue._sum.amount || 0),
      successfulTransactions: revenue._count._all,
      currency: "INR",
    },
    pagination: getPaginationResult(total, page, limit),
  };
};

// User report grouped by institute and role
export const getUserReportService = async (query = {}) => {
  const range = getDateRange(query);

  const where = {};

  if (query.instituteId) {
    const instituteId = Number(query.instituteId);

    if (!Number.isInteger(instituteId) || instituteId <= 0) {
      throw new Error("Invalid institute ID.");
    }

    where.instituteId = instituteId;
  }

  if (query.role) {
    const roles = ["OWNER", "ADMIN", "STAFF"];

    if (!roles.includes(query.role)) {
      throw new Error("Invalid user role.");
    }

    where.role = query.role;
  }

  addDateFilter(where, "createdAt", range);

  const groups = await prisma.user.groupBy({
    by: ["instituteId", "role"],
    where,
    _count: { _all: true },
  });

  const instituteIds = [...new Set(groups.map((item) => item.instituteId))];

  const institutes = instituteIds.length
    ? await prisma.institute.findMany({
        where: { id: { in: instituteIds } },
        select: {
          id: true,
          name: true,
          instituteCode: true,
        },
      })
    : [];

  const instituteMap = new Map(institutes.map((item) => [item.id, item]));

  const data = groups.map((item) => ({
    institute: instituteMap.get(item.instituteId) || null,
    role: item.role,
    totalUsers: item._count._all,
  }));

  return {
    data,
    summary: {
      totalUsers: groups.reduce((total, item) => total + item._count._all, 0),
      totalInstitutes: instituteIds.length,
    },
  };
};

// Audit log report
export const getAuditLogReportService = async (query = {}) => {
  const range = getDateRange(query);
  const { page, limit, skip } = getPagination(query);

  const where = {};

  const actorTypes = ["SUPER_ADMIN", "INSTITUTE_USER", "SYSTEM"];

  if (query.actorType) {
    if (!actorTypes.includes(query.actorType)) {
      throw new Error("Invalid actor type.");
    }

    where.actorType = query.actorType;
  }

  if (query.instituteId) {
    const instituteId = Number(query.instituteId);

    if (!Number.isInteger(instituteId) || instituteId <= 0) {
      throw new Error("Invalid institute ID.");
    }

    where.instituteId = instituteId;
  }

  addDateFilter(where, "createdAt", range);

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        superAdmin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        institute: {
          select: {
            id: true,
            name: true,
            instituteCode: true,
          },
        },
      },
    }),

    prisma.auditLog.count({ where }),
  ]);

  return {
    data: logs,
    pagination: getPaginationResult(total, page, limit),
  };
};

// Common export data service
export const getReportExportDataService = async (type, query = {}) => {
  if (!REPORT_TYPES.includes(type)) {
    throw new Error("Invalid report type.");
  }

  const exportQuery = {
    ...query,
    page: 1,
    limit: 10000,
  };

  let result;

  switch (type) {
    case "institutes":
      result = await getInstituteReportService(exportQuery);
      break;

    case "subscriptions":
      result = await getSubscriptionReportService(exportQuery);
      break;

    case "payments":
      result = await getPaymentReportService(exportQuery);
      break;

    case "users":
      result = await getUserReportService(exportQuery);
      break;

    case "audit-logs":
      result = await getAuditLogReportService(exportQuery);
      break;

    default:
      throw new Error("Invalid report type.");
  }

  return result.data;
};

export const getAvailableReportTypesService = () => REPORT_TYPES;
