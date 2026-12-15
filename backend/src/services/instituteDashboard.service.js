
import prisma from "../config/prisma.js";
import { ApiError } from "../lib/ApiError.js";

const getDateRange = () => {
  const now = new Date();

  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const startOfMonth = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );

  const startOfYear = new Date(
    now.getFullYear(),
    0,
    1
  );

  return {
    now,
    startOfToday,
    startOfMonth,
    startOfYear,
  };
};

// Get Institute Dashboard Overview
export const getInstituteDashboardOverviewService = async (
  instituteId
) => {
  if (!instituteId) {
    throw ApiError.badRequest("Institute ID is required");
  }

  const institute = await prisma.institute.findUnique({
    where: {
      id: instituteId,
    },
    select: {
      id: true,
      name: true,
      instituteCode: true,
      slug: true,
      email: true,
      phone: true,
      status: true,
    },
  });

  if (!institute) {
    throw ApiError.notFound("Institute not found");
  }

  const {
    startOfToday,
    startOfMonth,
    startOfYear,
  } = getDateRange();

  const [
    totalStudents,
    activeStudents,
    totalBatches,
    activeBatches,
    totalStaff,
    todayAttendance,
    monthlyAttendance,
    totalFeeCollection,
    monthlyFeeCollection,
    todayFeeCollection,
    pendingFees,
    recentStudents,
    recentPayments,
    recentActivities,
  ] = await Promise.all([
    // Total students
    prisma.student.count({
      where: {
        instituteId,
      },
    }),

    // Active students
    prisma.student.count({
      where: {
        instituteId,
        status: "ACTIVE",
      },
    }),

    // Total batches
    prisma.batch.count({
      where: {
        instituteId,
      },
    }),

    // Active batches
    prisma.batch.count({
      where: {
        instituteId,
        status: "ACTIVE",
      },
    }),

    // Total staff members
    prisma.user.count({
      where: {
        instituteId,
        role: "STAFF",
        isActive: true,
      },
    }),

    // Today's attendance records
    prisma.attendance.count({
      where: {
        instituteId,
        date: {
          gte: startOfToday,
          lte: new Date(),
        },
      },
    }),

    // Monthly attendance records
    prisma.attendance.count({
      where: {
        instituteId,
        date: {
          gte: startOfMonth,
        },
      },
    }),

    // Total successful fee collection
    prisma.feePayment.aggregate({
      where: {
        instituteId,
        status: "SUCCESS",
      },
      _sum: {
        amount: true,
      },
    }),

    // Monthly fee collection
    prisma.feePayment.aggregate({
      where: {
        instituteId,
        status: "SUCCESS",
        paidAt: {
          gte: startOfMonth,
        },
      },
      _sum: {
        amount: true,
      },
    }),

    // Today's fee collection
    prisma.feePayment.aggregate({
      where: {
        instituteId,
        status: "SUCCESS",
        paidAt: {
          gte: startOfToday,
        },
      },
      _sum: {
        amount: true,
      },
    }),

    // Pending fee amount
    prisma.studentFee.aggregate({
      where: {
        instituteId,
        status: "PENDING",
      },
      _sum: {
        pendingAmount: true,
      },
    }),

    // Recently added students
    prisma.student.findMany({
      where: {
        instituteId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
      },
    }),

    // Recent fee payments
    prisma.feePayment.findMany({
      where: {
        instituteId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        amount: true,
        status: true,
        paidAt: true,
        student: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),

    // Recent institute activities
    prisma.auditLog.findMany({
      where: {
        instituteId,
        actorType: "INSTITUTE_USER",
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 8,
      select: {
        id: true,
        action: true,
        entityType: true,
        description: true,
        createdAt: true,
      },
    }),
  ]);

  const totalCollected =
    Number(totalFeeCollection._sum.amount || 0);

  const monthlyCollected =
    Number(monthlyFeeCollection._sum.amount || 0);

  const todayCollected =
    Number(todayFeeCollection._sum.amount || 0);

  const totalPending =
    Number(pendingFees._sum.pendingAmount || 0);

  return {
    institute,

    statistics: {
      students: {
        total: totalStudents,
        active: activeStudents,
        inactive: totalStudents - activeStudents,
      },

      batches: {
        total: totalBatches,
        active: activeBatches,
      },

      staff: {
        total: totalStaff,
      },

      attendance: {
        today: todayAttendance,
        monthly: monthlyAttendance,
      },

      fees: {
        totalCollected,
        monthlyCollected,
        todayCollected,
        pendingAmount: totalPending,
      },
    },

    recentStudents,
    recentPayments: recentPayments.map((payment) => ({
      ...payment,
      amount: Number(payment.amount),
    })),

    recentActivities,

    generatedAt: new Date(),
  };
};

// Get Monthly Fee Collection
export const getInstituteMonthlyRevenueService = async (
  instituteId,
  year = new Date().getFullYear()
) => {
  if (!instituteId) {
    throw ApiError.badRequest("Institute ID is required");
  }

  const numericYear = Number(year);

  if (
    !Number.isInteger(numericYear) ||
    numericYear < 2000 ||
    numericYear > 2100
  ) {
    throw ApiError.badRequest("Invalid year");
  }

  const startDate = new Date(numericYear, 0, 1);
  const endDate = new Date(numericYear + 1, 0, 1);

  const payments = await prisma.feePayment.findMany({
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
  });

  const monthlyRevenue = Array.from(
    { length: 12 },
    (_, index) => ({
      month: new Date(numericYear, index, 1).toLocaleString(
        "en-IN",
        { month: "short" }
      ),
      monthNumber: index + 1,
      total: 0,
    })
  );

  for (const payment of payments) {
    if (!payment.paidAt) continue;

    const monthIndex = new Date(
      payment.paidAt
    ).getMonth();

    monthlyRevenue[monthIndex].total += Number(
      payment.amount
    );
  }

  return {
    year: numericYear,
    monthlyRevenue,
    totalRevenue: monthlyRevenue.reduce(
      (sum, item) => sum + item.total,
      0
    ),
  };
};

// Get Recent Institute Activities
export const getInstituteRecentActivitiesService = async (
  instituteId,
  limit = 10
) => {
  if (!instituteId) {
    throw ApiError.badRequest("Institute ID is required");
  }

  const safeLimit = Math.min(
    Math.max(Number(limit) || 10, 1),
    50
  );

  return prisma.auditLog.findMany({
    where: {
      instituteId,
      actorType: "INSTITUTE_USER",
    },
    orderBy: {
      createdAt: "desc",
    },
    take: safeLimit,
    select: {
      id: true,
      action: true,
      entityType: true,
      entityId: true,
      description: true,
      createdAt: true,
    },
  });
};
