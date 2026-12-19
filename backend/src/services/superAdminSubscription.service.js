
import prisma from "../config/prisma.js";

const allowedStatuses = [
  "TRIAL",
  "ACTIVE",
  "EXPIRED",
  "SUSPENDED",
  "CANCELLED",
];

const validId = (id) => {
  const value = Number(id);
  return Number.isInteger(value) && value > 0 ? value : null;
};

const calculateEndDate = (startDate, durationDays) => {
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + durationDays);
  return endDate;
};

// CREATE / ASSIGN SUBSCRIPTION
export const createSubscriptionService = async (data, superAdminId) => {
  const instituteId = validId(data.instituteId);
  const planId = validId(data.planId);
  const adminId = validId(superAdminId);

  if (!instituteId) {
    throw new Error("Valid institute ID is required.");
  }

  if (!planId) {
    throw new Error("Valid plan ID is required.");
  }

  if (!adminId) {
    throw new Error("Valid super admin ID is required.");
  }

  const status = data.status || "ACTIVE";

  if (!["ACTIVE", "TRIAL"].includes(status)) {
    throw new Error("New subscription status must be ACTIVE or TRIAL.");
  }

  return prisma.$transaction(async (tx) => {
    const institute = await tx.institute.findUnique({
      where: { id: instituteId },
    });

    if (!institute) {
      throw new Error("Institute not found.");
    }

    if (institute.status !== "ACTIVE") {
      throw new Error(
        "Subscription cannot be assigned to an inactive institute."
      );
    }

    const plan = await tx.plan.findUnique({
      where: { id: planId },
    });

    if (!plan) {
      throw new Error("Plan not found.");
    }

    if (!plan.isActive) {
      throw new Error("Selected plan is inactive.");
    }

    if (!Number.isInteger(Number(plan.durationDays)) || Number(plan.durationDays) <= 0) {
      throw new Error("Invalid subscription plan duration.");
    }

    const now = new Date();

    const existingSubscription = await tx.subscription.findFirst({
      where: {
        instituteId,
        status: { in: ["ACTIVE", "TRIAL"] },
        endDate: { gt: now },
      },
    });

    if (existingSubscription) {
      throw new Error(
        "Institute already has an active subscription. Extend or update the existing subscription."
      );
    }

    const subscription = await tx.subscription.create({
      data: {
        instituteId,
        planId,
        status,
        startDate: now,
        endDate: calculateEndDate(now, Number(plan.durationDays)),
        amount: plan.price,
        autoRenew: false,
      },
      include: {
        institute: {
          select: {
            id: true,
            name: true,
            instituteCode: true,
            status: true,
          },
        },
        plan: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: adminId,
        instituteId,
        action: "SUBSCRIPTION_CREATED",
        entityType: "Subscription",
        entityId: subscription.id,
        description: `Assigned ${plan.name} to ${institute.name}`,
      },
    });

    return subscription;
  });
};

// GET ALL SUBSCRIPTIONS
export const getAllSubscriptionsService = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const where = {};

  if (query.search?.trim()) {
    const search = query.search.trim();

    where.institute = {
      name: { contains: search },
    };
  }

  if (query.status) {
    if (!allowedStatuses.includes(query.status)) {
      throw new Error("Invalid subscription status filter.");
    }

    where.status = query.status;
  }

  if (query.instituteId) {
    const instituteId = validId(query.instituteId);

    if (!instituteId) {
      throw new Error("Invalid institute ID.");
    }

    where.instituteId = instituteId;
  }

  if (query.planId) {
    const planId = validId(query.planId);

    if (!planId) {
      throw new Error("Invalid plan ID.");
    }

    where.planId = planId;
  }

  const [subscriptions, total] = await prisma.$transaction([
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
            phone: true,
            status: true,
          },
        },
        plan: true,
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
    subscriptions,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// GET SUBSCRIPTION BY ID
export const getSubscriptionByIdService = async (id) => {
  const subscriptionId = validId(id);

  if (!subscriptionId) {
    throw new Error("Invalid subscription ID.");
  }

  const subscription = await prisma.subscription.findUnique({
    where: { id: subscriptionId },
    include: {
      institute: true,
      plan: true,
      payments: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!subscription) {
    throw new Error("Subscription not found.");
  }

  return subscription;
};

// UPDATE SUBSCRIPTION STATUS
export const updateSubscriptionStatusService = async (
  id,
  status,
  superAdminId
) => {
  const subscriptionId = validId(id);

  if (!subscriptionId) {
    throw new Error("Invalid subscription ID.");
  }

  if (!allowedStatuses.includes(status)) {
    throw new Error("Invalid subscription status.");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.subscription.findUnique({
      where: { id: subscriptionId },
    });

    if (!existing) {
      throw new Error("Subscription not found.");
    }

    const subscription = await tx.subscription.update({
      where: { id: subscriptionId },
      data: { status },
      include: {
        institute: true,
        plan: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId,
        instituteId: existing.instituteId,
        action: "SUBSCRIPTION_STATUS_UPDATED",
        entityType: "Subscription",
        entityId: subscriptionId,
        description: `Subscription status changed from ${existing.status} to ${status}`,
      },
    });

    return subscription;
  });
};

// EXTEND SUBSCRIPTION
export const extendSubscriptionService = async (
  id,
  extensionDays,
  superAdminId
) => {
  const subscriptionId = validId(id);
  const days = Number(extensionDays);

  if (!subscriptionId) {
    throw new Error("Invalid subscription ID.");
  }

  if (!Number.isInteger(days) || days <= 0 || days > 3650) {
    throw new Error("Extension days must be between 1 and 3650.");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.subscription.findUnique({
      where: { id: subscriptionId },
      include: {
        institute: true,
        plan: true,
      },
    });

    if (!existing) {
      throw new Error("Subscription not found.");
    }

    if (
      ["SUSPENDED", "CANCELLED"].includes(existing.status)
    ) {
      throw new Error(
        "Suspended or cancelled subscriptions cannot be extended."
      );
    }

    const now = new Date();

    const baseDate =
      existing.endDate > now ? existing.endDate : now;

    const newEndDate = calculateEndDate(baseDate, days);

    const subscription = await tx.subscription.update({
      where: { id: subscriptionId },
      data: {
        endDate: newEndDate,
        status: "ACTIVE",
      },
      include: {
        institute: true,
        plan: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId,
        instituteId: existing.instituteId,
        action: "SUBSCRIPTION_EXTENDED",
        entityType: "Subscription",
        entityId: subscriptionId,
        description: `Subscription extended by ${days} days`,
      },
    });

    return subscription;
  });
};
