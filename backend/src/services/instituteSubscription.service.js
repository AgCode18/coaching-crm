import prisma from "../config/prisma.js";

const getSubscriptionStatus = (subscription) => {
  if (!subscription) return "NO_SUBSCRIPTION";

  const now = new Date();
  const startDate = new Date(subscription.startDate);
  const endDate = new Date(subscription.endDate);

  if (subscription.status === "SUSPENDED") {
    return "SUSPENDED";
  }

  if (subscription.status === "CANCELLED") {
    return "CANCELLED";
  }

  if (
    ["ACTIVE", "TRIAL"].includes(subscription.status) &&
    startDate <= now &&
    endDate >= now
  ) {
    return subscription.status;
  }

  if (endDate < now || subscription.status === "EXPIRED") {
    return "EXPIRED";
  }

  return subscription.status;
};

// Get current subscription details
export const getInstituteCurrentSubscriptionService = async (instituteId) => {
  const institute = await prisma.institute.findUnique({
    where: {
      id: Number(instituteId),
    },
    select: {
      id: true,
      name: true,
      instituteCode: true,
      status: true,
      subscriptions: {
        include: {
          plan: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  if (!institute) {
    throw new Error("Institute not found.");
  }

  const now = new Date();

  const currentSubscription =
    institute.subscriptions.find((subscription) => {
      const status = getSubscriptionStatus(subscription);

      return (
        ["ACTIVE", "TRIAL"].includes(status) &&
        new Date(subscription.startDate) <= now &&
        new Date(subscription.endDate) >= now
      );
    }) || null;

  const latestSubscription =
    currentSubscription || institute.subscriptions[0] || null;

  const status = getSubscriptionStatus(latestSubscription);

  const daysRemaining = latestSubscription
    ? Math.max(
        0,
        Math.ceil(
          (new Date(latestSubscription.endDate).getTime() - now.getTime()) /
            (1000 * 60 * 60 * 24),
        ),
      )
    : 0;

  return {
    institute: {
      id: institute.id,
      name: institute.name,
      instituteCode: institute.instituteCode,
      status: institute.status,
    },

    subscription: latestSubscription
      ? {
          ...latestSubscription,
          effectiveStatus: status,
          daysRemaining,
          isExpired: status === "EXPIRED",
          canRenew: ["ACTIVE", "TRIAL", "EXPIRED"].includes(status),
        }
      : null,

    access: {
      hasValidSubscription:
        Boolean(currentSubscription) && institute.status === "ACTIVE",
      requiresRenewal: !currentSubscription || institute.status !== "ACTIVE",
    },
  };
};

// Get subscription history
export const getInstituteSubscriptionHistoryService = async (
  instituteId,
  query = {},
) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

  const skip = (page - 1) * limit;

  const where = {
    instituteId: Number(instituteId),
  };

  if (query.status) {
    const allowedStatuses = [
      "TRIAL",
      "ACTIVE",
      "EXPIRED",
      "SUSPENDED",
      "CANCELLED",
    ];

    if (!allowedStatuses.includes(query.status)) {
      throw new Error("Invalid subscription status.");
    }

    where.status = query.status;
  }

  const [subscriptions, total] = await prisma.$transaction([
    prisma.subscription.findMany({
      where,
      include: {
        plan: true,
        payments: {
          orderBy: {
            createdAt: "desc",
          },
          take: 5,
          select: {
            id: true,
            amount: true,
            currency: true,
            status: true,
            provider: true,
            paidAt: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.subscription.count({ where }),
  ]);

  return {
    subscriptions: subscriptions.map((subscription) => ({
      ...subscription,
      effectiveStatus: getSubscriptionStatus(subscription),
    })),

    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get renewal eligibility
export const getInstituteRenewalEligibilityService = async (instituteId) => {
  const result = await getInstituteCurrentSubscriptionService(instituteId);

  const subscription = result.subscription;

  if (result.institute.status !== "ACTIVE") {
    return {
      eligible: false,
      reason: "INSTITUTE_INACTIVE",
      message: "Your institute account is currently inactive.",
      subscription,
    };
  }

  if (!subscription) {
    return {
      eligible: false,
      reason: "NO_SUBSCRIPTION",
      message: "No subscription is available. Please contact support.",
      subscription: null,
    };
  }

  if (!["ACTIVE", "TRIAL", "EXPIRED"].includes(subscription.effectiveStatus)) {
    return {
      eligible: false,
      reason: subscription.effectiveStatus,
      message: "This subscription cannot currently be renewed.",
      subscription,
    };
  }

  return {
    eligible: true,
    reason: null,
    message: "Your institute is eligible for subscription renewal.",
    subscription,
  };
};
