
import prisma from "../config/prisma.js";

const ALLOWED_ACTOR_TYPES = ["SUPER_ADMIN", "INSTITUTE_USER", "SYSTEM"];

const parseId = (value) => {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid ID.");
  }

  return id;
};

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

const buildAuditLogWhere = (query = {}) => {
  const {
    actorType,
    action,
    entityType,
    entityId,
    instituteId,
    superAdminId,
    dateFrom,
    dateTo,
    search,
  } = query;

  const where = {};

  if (actorType) {
    if (!ALLOWED_ACTOR_TYPES.includes(actorType)) {
      throw new Error("Invalid actor type.");
    }

    where.actorType = actorType;
  }

  if (action) {
    where.action = {
      contains: String(action).trim(),
    };
  }

  if (entityType) {
    where.entityType = {
      contains: String(entityType).trim(),
    };
  }

  if (entityId) {
    where.entityId = String(entityId).trim();
  }

  if (instituteId) {
    where.instituteId = parseId(instituteId);
  }

  if (superAdminId) {
    where.superAdminId = parseId(superAdminId);
  }

  const from = parseDate(dateFrom);
  const to = parseDate(dateTo, true);

  if (from || to) {
    where.createdAt = {};

    if (from) where.createdAt.gte = from;
    if (to) where.createdAt.lte = to;

    if (from && to && from > to) {
      throw new Error("dateFrom cannot be later than dateTo.");
    }
  }

  if (search && String(search).trim()) {
    const searchTerm = String(search).trim();

    where.OR = [
      { action: { contains: searchTerm } },
      { description: { contains: searchTerm } },
      { entityType: { contains: searchTerm } },
      { entityId: { contains: searchTerm } },
      { ipAddress: { contains: searchTerm } },
      {
        institute: {
          is: {
            name: { contains: searchTerm },
          },
        },
      },
      {
        superAdmin: {
          is: {
            name: { contains: searchTerm },
          },
        },
      },
    ];
  }

  return where;
};

// Get all audit logs with filters and pagination
export const getAllAuditLogsService = async (query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20)
  );

  const skip = (page - 1) * limit;
  const where = buildAuditLogWhere(query);

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: "desc",
      },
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
    logs,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

// Get one audit log by ID
export const getAuditLogByIdService = async (id) => {
  const auditLogId = parseId(id);

  const log = await prisma.auditLog.findUnique({
    where: {
      id: auditLogId,
    },
    include: {
      superAdmin: {
        select: {
          id: true,
          name: true,
          email: true,
          isActive: true,
        },
      },
      institute: {
        select: {
          id: true,
          name: true,
          instituteCode: true,
          email: true,
          phone: true,
        },
      },
    },
  });

  if (!log) {
    throw new Error("Audit log not found.");
  }

  return log;
};

// Get audit log dashboard statistics
export const getAuditLogStatsService = async () => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    totalLogs,
    last30Days,
    actorBreakdown,
    todayLogs,
  ] = await Promise.all([
    prisma.auditLog.count(),

    prisma.auditLog.count({
      where: {
        createdAt: {
          gte: thirtyDaysAgo,
        },
      },
    }),

    prisma.auditLog.groupBy({
      by: ["actorType"],
      _count: {
        _all: true,
      },
    }),

    prisma.auditLog.count({
      where: {
        createdAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
      },
    }),
  ]);

  const actors = {
    SUPER_ADMIN: 0,
    INSTITUTE_USER: 0,
    SYSTEM: 0,
  };

  actorBreakdown.forEach((item) => {
    actors[item.actorType] = item._count._all;
  });

  return {
    totalLogs,
    last30Days,
    todayLogs,
    actors,
  };
};
