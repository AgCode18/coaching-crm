import prisma from "../config/prisma.js";

// DASHBOARD OVERVIEW
export const getDashboardOverviewService = async () => {
  const now = new Date();

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalInstitutes,
    activeInstitutes,
    inactiveInstitutes,
    suspendedInstitutes,
    totalUsers,
    totalSubscriptions,
    activeSubscriptions,
    expiredSubscriptions,
    suspendedSubscriptions,
    totalRevenue,
    monthlyRevenue,
    totalPayments,
    successfulPayments,
    pendingPayments,
    failedPayments,
  ] = await Promise.all([
    prisma.institute.count(),

    prisma.institute.count({
      where: { status: "ACTIVE" },
    }),

    prisma.institute.count({
      where: { status: "INACTIVE" },
    }),

    prisma.institute.count({
      where: { status: "SUSPENDED" },
    }),

    prisma.user.count(),

    prisma.subscription.count(),

    prisma.subscription.count({
      where: {
        status: { in: ["ACTIVE", "TRIAL"] },
        endDate: { gt: now },
      },
    }),

    prisma.subscription.count({
      where: {
        OR: [
          { status: "EXPIRED" },
          {
            status: { in: ["ACTIVE", "TRIAL"] },
            endDate: { lte: now },
          },
        ],
      },
    }),

    prisma.subscription.count({
      where: { status: "SUSPENDED" },
    }),

    prisma.subscriptionPayment.aggregate({
      where: { status: "SUCCESS" },
      _sum: { amount: true },
    }),

    prisma.subscriptionPayment.aggregate({
      where: {
        status: "SUCCESS",
        paidAt: { gte: monthStart, lte: now },
      },
      _sum: { amount: true },
    }),

    prisma.subscriptionPayment.count(),

    prisma.subscriptionPayment.count({
      where: { status: "SUCCESS" },
    }),

    prisma.subscriptionPayment.count({
      where: {
        status: { in: ["CREATED", "PENDING"] },
      },
    }),

    prisma.subscriptionPayment.count({
      where: { status: "FAILED" },
    }),
  ]);

  return {
    institutes: {
      total: totalInstitutes,
      active: activeInstitutes,
      inactive: inactiveInstitutes,
      suspended: suspendedInstitutes,
    },

    users: {
      total: totalUsers,
    },

    subscriptions: {
      total: totalSubscriptions,
      active: activeSubscriptions,
      expired: expiredSubscriptions,
      suspended: suspendedSubscriptions,
    },

    revenue: {
      total: Number(totalRevenue._sum.amount || 0),
      currentMonth: Number(monthlyRevenue._sum.amount || 0),
      currency: "INR",
    },

    payments: {
      total: totalPayments,
      successful: successfulPayments,
      pending: pendingPayments,
      failed: failedPayments,
    },
  };
};

// MONTHLY REVENUE GRAPH - LAST 6 MONTHS
export const getMonthlyRevenueService = async () => {
  const now = new Date();

  const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const payments = await prisma.subscriptionPayment.findMany({
    where: {
      status: "SUCCESS",
      paidAt: {
        gte: startDate,
        lte: now,
      },
    },
    select: {
      amount: true,
      paidAt: true,
    },
    orderBy: {
      paidAt: "asc",
    },
  });

  const monthlyData = [];

  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);

    monthlyData.push({
      month: date.toLocaleString("en-IN", {
        month: "short",
        year: "numeric",
      }),
      year: date.getFullYear(),
      monthNumber: date.getMonth() + 1,
      revenue: 0,
      transactions: 0,
    });
  }

  for (const payment of payments) {
    if (!payment.paidAt) continue;

    const paymentMonth = payment.paidAt.getMonth();
    const paymentYear = payment.paidAt.getFullYear();

    const monthRecord = monthlyData.find(
      (item) =>
        item.monthNumber === paymentMonth + 1 && item.year === paymentYear,
    );

    if (monthRecord) {
      monthRecord.revenue += Number(payment.amount);
      monthRecord.transactions += 1;
    }
  }

  return monthlyData;
};

// RECENT SUBSCRIPTION PAYMENTS
export const getRecentPaymentsService = async () => {
  return prisma.subscriptionPayment.findMany({
    take: 10,
    orderBy: {
      createdAt: "desc",
    },
    include: {
      institute: {
        select: {
          id: true,
          name: true,
          instituteCode: true,
        },
      },
      subscription: {
        include: {
          plan: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });
};

// RECENT INSTITUTE REGISTRATIONS
export const getRecentInstitutesService = async () => {
  return prisma.institute.findMany({
    take: 10,
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      instituteCode: true,
      email: true,
      city: true,
      status: true,
      createdAt: true,
    },
  });
};

// RECENT AUDIT ACTIVITIES
export const getRecentActivitiesService = async () => {
  return prisma.auditLog.findMany({
    take: 15,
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
  });
};

// COMPLETE DASHBOARD DATA
export const getSuperAdminDashboardService = async () => {
  const [
    overview,
    monthlyRevenue,
    recentPayments,
    recentInstitutes,
    recentActivities,
  ] = await Promise.all([
    getDashboardOverviewService(),
    getMonthlyRevenueService(),
    getRecentPaymentsService(),
    getRecentInstitutesService(),
    getRecentActivitiesService(),
  ]);

  return {
    overview,
    monthlyRevenue,
    recentPayments,
    recentInstitutes,
    recentActivities,
  };
};
