import prisma from "../config/prisma.js";

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

export const createSuperAdminSessionService = async ({
  superAdminId,
  ipAddress,
  userAgent,
  expiresAt,
}) => {
  return prisma.superAdminSession.create({
    data: {
      superAdminId,
      ipAddress,
      userAgent,
      expiresAt,
    },
  });
};

export const recordLoginAttemptService = async ({
  email,
  ipAddress,
  userAgent,
  isSuccessful,
}) => {
  return prisma.superAdminLoginAttempt.create({
    data: {
      email: email.toLowerCase().trim(),
      ipAddress,
      userAgent,
      isSuccessful,
    },
  });
};

export const checkLoginLockoutService = async (email) => {
  const since = new Date(Date.now() - LOCKOUT_MINUTES * 60 * 1000);

  const failedAttempts = await prisma.superAdminLoginAttempt.count({
    where: {
      email: email.toLowerCase().trim(),
      isSuccessful: false,
      attemptedAt: { gte: since },
    },
  });

  return {
    isBlocked: failedAttempts >= MAX_LOGIN_ATTEMPTS,
    remainingAttempts: Math.max(0, MAX_LOGIN_ATTEMPTS - failedAttempts),
    lockoutMinutes: LOCKOUT_MINUTES,
  };
};

export const validateSuperAdminSessionService = async (
  sessionId,
  superAdminId,
) => {
  if (!sessionId) return null;

  const session = await prisma.superAdminSession.findFirst({
    where: {
      id: sessionId,
      superAdminId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
  });

  if (!session) return null;

  // Update last activity without blocking the request on failure.
  prisma.superAdminSession
    .update({
      where: { id: session.id },
      data: { lastActiveAt: new Date() },
    })
    .catch(() => {});

  return session;
};

export const getSuperAdminSessionsService = async (superAdminId) => {
  return prisma.superAdminSession.findMany({
    where: {
      superAdminId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      ipAddress: true,
      userAgent: true,
      lastActiveAt: true,
      expiresAt: true,
      createdAt: true,
    },
    orderBy: { lastActiveAt: "desc" },
  });
};

export const revokeSuperAdminSessionService = async (
  sessionId,
  superAdminId,
  currentSessionId,
) => {
  if (sessionId === currentSessionId) {
    throw new Error("CURRENT_SESSION_CANNOT_BE_REVOKED_HERE");
  }

  const session = await prisma.superAdminSession.findFirst({
    where: {
      id: sessionId,
      superAdminId,
      revokedAt: null,
    },
  });

  if (!session) throw new Error("SESSION_NOT_FOUND");

  return prisma.superAdminSession.update({
    where: { id: sessionId },
    data: { revokedAt: new Date() },
  });
};

export const revokeOtherSuperAdminSessionsService = async (
  superAdminId,
  currentSessionId,
) => {
  return prisma.superAdminSession.updateMany({
    where: {
      superAdminId,
      id: { not: currentSessionId },
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
};

export const revokeAllSuperAdminSessionsService = async (superAdminId) => {
  return prisma.superAdminSession.updateMany({
    where: {
      superAdminId,
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
};

export const getSuperAdminLoginHistoryService = async (query) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

  const where = {};

  if (query.email) {
    where.email = {
      contains: String(query.email).trim(),
    };
  }

  if (query.status === "SUCCESS") where.isSuccessful = true;
  if (query.status === "FAILED") where.isSuccessful = false;

  if (query.dateFrom || query.dateTo) {
    where.attemptedAt = {};
    if (query.dateFrom) {
      const from = new Date(query.dateFrom);
      if (Number.isNaN(from.getTime())) throw new Error("INVALID_DATE_FROM");
      where.attemptedAt.gte = from;
    }
    if (query.dateTo) {
      const to = new Date(query.dateTo);
      if (Number.isNaN(to.getTime())) throw new Error("INVALID_DATE_TO");
      to.setHours(23, 59, 59, 999);
      where.attemptedAt.lte = to;
    }
  }

  const [data, total] = await prisma.$transaction([
    prisma.superAdminLoginAttempt.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { attemptedAt: "desc" },
      select: {
        id: true,
        email: true,
        ipAddress: true,
        userAgent: true,
        isSuccessful: true,
        attemptedAt: true,
      },
    }),
    prisma.superAdminLoginAttempt.count({ where }),
  ]);

  return {
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getSuperAdminSecurityOverviewService = async () => {
  const now = new Date();
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [
    activeSessions,
    failedLoginsToday,
    successfulLoginsToday,
    recentFailedLogins,
  ] = await prisma.$transaction([
    prisma.superAdminSession.count({
      where: { revokedAt: null, expiresAt: { gt: now } },
    }),
    prisma.superAdminLoginAttempt.count({
      where: { isSuccessful: false, attemptedAt: { gte: since } },
    }),
    prisma.superAdminLoginAttempt.count({
      where: { isSuccessful: true, attemptedAt: { gte: since } },
    }),
    prisma.superAdminLoginAttempt.findMany({
      where: { isSuccessful: false },
      take: 5,
      orderBy: { attemptedAt: "desc" },
      select: {
        id: true,
        email: true,
        ipAddress: true,
        attemptedAt: true,
      },
    }),
  ]);

  return {
    activeSessions,
    failedLoginsLast24Hours: failedLoginsToday,
    successfulLoginsLast24Hours: successfulLoginsToday,
    recentFailedLogins,
  };
};
