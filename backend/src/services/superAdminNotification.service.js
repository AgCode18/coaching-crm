import prisma from "../config/prisma.js";

const ALLOWED_TYPES = ["INFO", "SUCCESS", "WARNING", "ERROR"];

const ALLOWED_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"];

const validId = (value) => {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid ID.");
  }

  return id;
};

const validateNotification = (data) => {
  const title = String(data.title || "").trim();
  const message = String(data.message || "").trim();

  if (!title || title.length < 3 || title.length > 200) {
    throw new Error("Title must be between 3 and 200 characters.");
  }

  if (!message || message.length > 10000) {
    throw new Error("Message is required and cannot exceed 10000 characters.");
  }

  const type = data.type || "INFO";
  const priority = data.priority || "NORMAL";

  if (!ALLOWED_TYPES.includes(type)) {
    throw new Error("Invalid notification type.");
  }

  if (!ALLOWED_PRIORITIES.includes(priority)) {
    throw new Error("Invalid notification priority.");
  }

  let expiresAt;

  if (data.expiresAt) {
    expiresAt = new Date(data.expiresAt);

    if (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
      throw new Error("Expiry date must be a valid future date.");
    }
  }

  return {
    title,
    message,
    type,
    priority,
    expiresAt,
  };
};

// Create notification
export const createNotificationService = async (data, superAdminId) => {
  const validated = validateNotification(data);

  const targetType = data.targetType || "ALL";

  if (!["ALL", "INSTITUTE"].includes(targetType)) {
    throw new Error("Invalid notification target.");
  }

  const instituteId =
    targetType === "INSTITUTE" ? validId(data.instituteId) : null;

  return prisma.$transaction(async (tx) => {
    if (instituteId) {
      const institute = await tx.institute.findUnique({
        where: { id: instituteId },
        select: { id: true, status: true },
      });

      if (!institute) {
        throw new Error("Institute not found.");
      }
    }

    const institutes = await tx.institute.findMany({
      where: instituteId
        ? { id: instituteId }
        : { status: "ACTIVE" },
      select: { id: true },
    });

    if (institutes.length === 0) {
      throw new Error("No eligible institutes found.");
    }

    const notification = await tx.platformNotification.create({
      data: {
        ...validated,
        targetType,
        instituteId,
        createdById: Number(superAdminId),
        isActive: true,
      },
    });

    await tx.notificationRecipient.createMany({
      data: institutes.map((institute) => ({
        notificationId: notification.id,
        instituteId: institute.id,
      })),
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: Number(superAdminId),
        action: "PLATFORM_NOTIFICATION_CREATED",
        entityType: "PlatformNotification",

        // Prisma Int field: do not convert to String
        entityId: notification.id,

        description: `Notification "${notification.title}" was sent to ${institutes.length} institute(s).`,
      },
    });

    return {
      ...notification,
      recipientCount: institutes.length,
    };
  });
};

// Get all notifications
export const getAllNotificationsService = async (query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20),
  );

  const where = {};

  if (query.type) {
    if (!ALLOWED_TYPES.includes(query.type)) {
      throw new Error("Invalid notification type.");
    }

    where.type = query.type;
  }

  if (query.priority) {
    if (!ALLOWED_PRIORITIES.includes(query.priority)) {
      throw new Error("Invalid notification priority.");
    }

    where.priority = query.priority;
  }

  if (query.targetType) {
    where.targetType = query.targetType;
  }

  if (query.search) {
    where.OR = [
      { title: { contains: String(query.search).trim() } },
      { message: { contains: String(query.search).trim() } },
    ];
  }

  if (query.isActive !== undefined) {
    where.isActive = query.isActive === "true";
  }

  const [notifications, total] = await Promise.all([
    prisma.platformNotification.findMany({
      where,
      skip: (page - 1) * limit,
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
        _count: {
          select: {
            recipients: true,
          },
        },
      },
    }),

    prisma.platformNotification.count({ where }),
  ]);

  return {
    notifications,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get notification details
export const getNotificationByIdService = async (id) => {
  const notificationId = validId(id);

  const notification = await prisma.platformNotification.findUnique({
    where: { id: notificationId },
    include: {
      institute: true,
      recipients: {
        include: {
          institute: {
            select: {
              id: true,
              name: true,
              instituteCode: true,
            },
          },
        },
      },
    },
  });

  if (!notification) {
    throw new Error("Notification not found.");
  }

  return notification;
};

// Activate / deactivate notification
export const updateNotificationStatusService = async (
  id,
  isActive,
  superAdminId,
) => {
  const notificationId = validId(id);

  if (typeof isActive !== "boolean") {
    throw new Error("isActive must be a boolean.");
  }

  const notification = await prisma.$transaction(async (tx) => {
    const updated = await tx.platformNotification.update({
      where: { id: notificationId },
      data: { isActive },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: Number(superAdminId),
        action: isActive
          ? "PLATFORM_NOTIFICATION_ACTIVATED"
          : "PLATFORM_NOTIFICATION_DEACTIVATED",
        entityType: "PlatformNotification",
        entityId: notificationId,
        description: `Notification "${updated.title}" was ${isActive ? "activated" : "deactivated"}.`,
      },
    });

    return updated;
  });

  return notification;
};

// Delete notification
export const deleteNotificationService = async (id, superAdminId) => {
  const notificationId = validId(id);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.platformNotification.findUnique({
      where: { id: notificationId },
      select: { id: true, title: true },
    });

    if (!existing) {
      throw new Error("Notification not found.");
    }

    await tx.platformNotification.delete({
      where: { id: notificationId },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: Number(superAdminId),
        action: "PLATFORM_NOTIFICATION_DELETED",
        entityType: "PlatformNotification",
        entityId: notificationId,
        description: `Notification "${existing.title}" was deleted.`,
      },
    });

    return { message: "Notification deleted successfully." };
  });
};

// Notification statistics
export const getNotificationStatsService = async () => {
  const [total, active, inactive, recipients, unread] = await Promise.all([
    prisma.platformNotification.count(),
    prisma.platformNotification.count({ where: { isActive: true } }),
    prisma.platformNotification.count({ where: { isActive: false } }),
    prisma.notificationRecipient.count(),
    prisma.notificationRecipient.count({ where: { isRead: false } }),
  ]);

  return {
    total,
    active,
    inactive,
    totalRecipients: recipients,
    unreadRecipients: unread,
  };
};
