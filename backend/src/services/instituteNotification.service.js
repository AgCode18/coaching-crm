import prisma from "../config/prisma.js";

// Get notification statistics
export const getInstituteNotificationStatsService = async (instituteId) => {
  const now = new Date();

  const where = {
    instituteId: Number(instituteId),
    notification: {
      isActive: true,
      OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
    },
  };

  const [total, unread, read] = await Promise.all([
    prisma.notificationRecipient.count({
      where,
    }),

    prisma.notificationRecipient.count({
      where: {
        ...where,
        isRead: false,
      },
    }),

    prisma.notificationRecipient.count({
      where: {
        ...where,
        isRead: true,
      },
    }),
  ]);

  return {
    total,
    unread,
    read,
  };
};

// Get institute notifications
export const getInstituteNotificationsService = async (
  instituteId,
  query = {},
) => {
  const { page = 1, limit = 10, search = "", type, priority, isRead } = query;

  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));
  const skip = (pageNumber - 1) * pageSize;

  const now = new Date();

  const where = {
    instituteId: Number(instituteId),

    notification: {
      isActive: true,

      OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],

      ...(type ? { type } : {}),
      ...(priority ? { priority } : {}),

      ...(search
        ? {
            OR: [
              {
                title: {
                  contains: String(search),
                },
              },
              {
                message: {
                  contains: String(search),
                },
              },
            ],
          }
        : {}),
    },

    ...(isRead !== undefined && isRead !== ""
      ? {
          isRead: String(isRead) === "true",
        }
      : {}),
  };

  const [notifications, total] = await Promise.all([
    prisma.notificationRecipient.findMany({
      where,
      include: {
        notification: {
          select: {
            id: true,
            title: true,
            message: true,
            type: true,
            priority: true,
            targetType: true,
            createdAt: true,
            expiresAt: true,
          },
        },
      },
      orderBy: {
        notification: {
          createdAt: "desc",
        },
      },
      skip,
      take: pageSize,
    }),

    prisma.notificationRecipient.count({
      where,
    }),
  ]);

  return {
    notifications: notifications.map((item) => ({
      recipientId: item.id,
      notificationId: item.notificationId,
      title: item.notification.title,
      message: item.notification.message,
      type: item.notification.type,
      priority: item.notification.priority,
      targetType: item.notification.targetType,
      isRead: item.isRead,
      readAt: item.readAt,
      createdAt: item.notification.createdAt,
      expiresAt: item.notification.expiresAt,
    })),

    pagination: {
      total,
      page: pageNumber,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
      hasNextPage: pageNumber * pageSize < total,
      hasPreviousPage: pageNumber > 1,
    },
  };
};

// Get notification details
export const getInstituteNotificationByIdService = async (
  instituteId,
  notificationId,
) => {
  const recipient = await prisma.notificationRecipient.findFirst({
    where: {
      notificationId: Number(notificationId),
      instituteId: Number(instituteId),

      notification: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }],
      },
    },

    include: {
      notification: {
        select: {
          id: true,
          title: true,
          message: true,
          type: true,
          priority: true,
          targetType: true,
          createdAt: true,
          expiresAt: true,
        },
      },
    },
  });

  if (!recipient) {
    throw new Error("Notification not found");
  }

  return {
    recipientId: recipient.id,
    notificationId: recipient.notificationId,
    title: recipient.notification.title,
    message: recipient.notification.message,
    type: recipient.notification.type,
    priority: recipient.notification.priority,
    targetType: recipient.notification.targetType,
    isRead: recipient.isRead,
    readAt: recipient.readAt,
    createdAt: recipient.notification.createdAt,
    expiresAt: recipient.notification.expiresAt,
  };
};

// Mark a notification as read
export const markInstituteNotificationReadService = async (
  instituteId,
  notificationId,
) => {
  const recipient = await prisma.notificationRecipient.findFirst({
    where: {
      notificationId: Number(notificationId),
      instituteId: Number(instituteId),
    },
  });

  if (!recipient) {
    throw new Error("Notification not found");
  }

  if (recipient.isRead) {
    return recipient;
  }

  return prisma.notificationRecipient.update({
    where: {
      id: recipient.id,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });
};

// Mark all notifications as read
export const markAllInstituteNotificationsReadService = async (instituteId) => {
  const now = new Date();

  const result = await prisma.notificationRecipient.updateMany({
    where: {
      instituteId: Number(instituteId),
      isRead: false,

      notification: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
      },
    },

    data: {
      isRead: true,
      readAt: now,
    },
  });

  return {
    updatedCount: result.count,
  };
};

// Mark a notification as unread
export const markInstituteNotificationUnreadService = async (
  instituteId,
  notificationId,
) => {
  const recipient = await prisma.notificationRecipient.findFirst({
    where: {
      notificationId: Number(notificationId),
      instituteId: Number(instituteId),
    },
  });

  if (!recipient) {
    throw new Error("Notification not found");
  }

  return prisma.notificationRecipient.update({
    where: {
      id: recipient.id,
    },
    data: {
      isRead: false,
      readAt: null,
    },
  });
};
