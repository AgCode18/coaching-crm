import crypto from "crypto";
import prisma from "../config/prisma.js";

// Generate unique ticket number
const generateTicketNumber = () => {
  const random = crypto.randomBytes(3).toString("hex").toUpperCase();

  return `TKT-${Date.now()}-${random}`;
};

// Create support ticket
export const createInstituteSupportTicketService = async (
  instituteId,
  data,
  userId,
) => {
  const {
    subject,
    description,
    category = "OTHER",
    priority = "MEDIUM",
  } = data;

  if (!subject?.trim()) {
    throw new Error("Ticket subject is required");
  }

  if (!description?.trim()) {
    throw new Error("Ticket description is required");
  }

  const validCategories = [
    "TECHNICAL",
    "BILLING",
    "SUBSCRIPTION",
    "ACCOUNT",
    "OTHER",
  ];

  const validPriorities = ["LOW", "MEDIUM", "HIGH", "URGENT"];

  if (!validCategories.includes(category)) {
    throw new Error("Invalid ticket category");
  }

  if (!validPriorities.includes(priority)) {
    throw new Error("Invalid ticket priority");
  }

  return prisma.$transaction(async (tx) => {
    const ticket = await tx.supportTicket.create({
      data: {
        ticketNumber: generateTicketNumber(),
        instituteId: Number(instituteId),
        subject: subject.trim(),
        description: description.trim(),
        category,
        priority,
        status: "OPEN",
      },
    });

    await tx.supportTicketReply.create({
      data: {
        ticketId: ticket.id,
        senderType: "INSTITUTE_USER",
        senderId: Number(userId),
        message: description.trim(),
        isInternal: false,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId: Number(instituteId),
        action: "SUPPORT_TICKET_CREATED",
        entityType: "SUPPORT_TICKET",
        entityId: String(ticket.id),
        description: `Support ticket ${ticket.ticketNumber} created`,
      },
    });

    return ticket;
  });
};

// Get all institute support tickets
export const getInstituteSupportTicketsService = async (
  instituteId,
  query = {},
) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    status,
    priority,
    category,
  } = query;

  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));
  const skip = (pageNumber - 1) * pageSize;

  const where = {
    instituteId: Number(instituteId),

    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(category ? { category } : {}),

    ...(search
      ? {
          OR: [
            {
              ticketNumber: {
                contains: String(search),
              },
            },
            {
              subject: {
                contains: String(search),
              },
            },
          ],
        }
      : {}),
  };

  const [tickets, total] = await Promise.all([
    prisma.supportTicket.findMany({
      where,
      select: {
        id: true,
        ticketNumber: true,
        subject: true,
        category: true,
        priority: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        resolvedAt: true,
        _count: {
          select: {
            replies: true,
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      skip,
      take: pageSize,
    }),

    prisma.supportTicket.count({ where }),
  ]);

  return {
    tickets,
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

// Get support ticket details and public replies
export const getInstituteSupportTicketByIdService = async (
  instituteId,
  ticketId,
) => {
  const ticket = await prisma.supportTicket.findFirst({
    where: {
      id: Number(ticketId),
      instituteId: Number(instituteId),
    },

    include: {
      replies: {
        where: {
          isInternal: false,
        },
        orderBy: {
          createdAt: "asc",
        },
      },
    },
  });

  if (!ticket) {
    throw new Error("Support ticket not found");
  }

  return ticket;
};

// Reply to support ticket
export const replyInstituteSupportTicketService = async (
  instituteId,
  ticketId,
  userId,
  message,
) => {
  if (!message?.trim()) {
    throw new Error("Reply message is required");
  }

  return prisma.$transaction(async (tx) => {
    const ticket = await tx.supportTicket.findFirst({
      where: {
        id: Number(ticketId),
        instituteId: Number(instituteId),
      },
    });

    if (!ticket) {
      throw new Error("Support ticket not found");
    }

    if (ticket.status === "CLOSED") {
      throw new Error("Cannot reply to a closed ticket");
    }

    const reply = await tx.supportTicketReply.create({
      data: {
        ticketId: ticket.id,
        senderType: "INSTITUTE_USER",
        senderId: Number(userId),
        message: message.trim(),
        isInternal: false,
      },
    });

    const updatedTicket = await tx.supportTicket.update({
      where: {
        id: ticket.id,
      },
      data: {
        status:
          ticket.status === "WAITING_FOR_RESPONSE"
            ? "IN_PROGRESS"
            : ticket.status,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId: Number(instituteId),
        action: "SUPPORT_TICKET_REPLIED",
        entityType: "SUPPORT_TICKET",
        entityId: String(ticket.id),
        description: `Institute replied to ticket ${ticket.ticketNumber}`,
      },
    });

    return {
      reply,
      ticket: updatedTicket,
    };
  });
};

// Close support ticket
export const closeInstituteSupportTicketService = async (
  instituteId,
  ticketId,
  userId,
) => {
  return prisma.$transaction(async (tx) => {
    const ticket = await tx.supportTicket.findFirst({
      where: {
        id: Number(ticketId),
        instituteId: Number(instituteId),
      },
    });

    if (!ticket) {
      throw new Error("Support ticket not found");
    }

    if (ticket.status === "CLOSED") {
      throw new Error("Ticket is already closed");
    }

    const updatedTicket = await tx.supportTicket.update({
      where: {
        id: ticket.id,
      },
      data: {
        status: "CLOSED",
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId: Number(instituteId),
        action: "SUPPORT_TICKET_CLOSED",
        entityType: "SUPPORT_TICKET",
        entityId: String(ticket.id),
        description: `Ticket ${ticket.ticketNumber} closed by institute`,
      },
    });

    return updatedTicket;
  });
};

// Get support ticket statistics
export const getInstituteSupportTicketStatsService = async (instituteId) => {
  const where = {
    instituteId: Number(instituteId),
  };

  const [total, open, inProgress, waitingForResponse, resolved, closed] =
    await Promise.all([
      prisma.supportTicket.count({ where }),

      prisma.supportTicket.count({
        where: { ...where, status: "OPEN" },
      }),

      prisma.supportTicket.count({
        where: { ...where, status: "IN_PROGRESS" },
      }),

      prisma.supportTicket.count({
        where: { ...where, status: "WAITING_FOR_RESPONSE" },
      }),

      prisma.supportTicket.count({
        where: { ...where, status: "RESOLVED" },
      }),

      prisma.supportTicket.count({
        where: { ...where, status: "CLOSED" },
      }),
    ]);

  return {
    total,
    open,
    inProgress,
    waitingForResponse,
    resolved,
    closed,
  };
};
