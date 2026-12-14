import crypto from "crypto";
import prisma from "../config/prisma.js";

const STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_FOR_RESPONSE",
  "RESOLVED",
  "CLOSED",
];

const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];

const CATEGORIES = ["TECHNICAL", "BILLING", "SUBSCRIPTION", "ACCOUNT", "OTHER"];

const validId = (value) => {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid ID.");
  }

  return id;
};

const generateTicketNumber = () => {
  return `TKT-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

const validateTicketFilters = (query) => {
  if (query.status && !STATUSES.includes(query.status)) {
    throw new Error("Invalid ticket status.");
  }

  if (query.priority && !PRIORITIES.includes(query.priority)) {
    throw new Error("Invalid ticket priority.");
  }

  if (query.category && !CATEGORIES.includes(query.category)) {
    throw new Error("Invalid ticket category.");
  }
};

const ticketInclude = {
  institute: {
    select: {
      id: true,
      name: true,
      instituteCode: true,
      email: true,
      phone: true,
    },
  },
  replies: {
    orderBy: {
      createdAt: "asc",
    },
  },
};

// Get all tickets
export const getAllSupportTicketsService = async (query = {}) => {
  validateTicketFilters(query);

  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 20),
  );

  const where = {};

  if (query.status) where.status = query.status;
  if (query.priority) where.priority = query.priority;
  if (query.category) where.category = query.category;

  if (query.instituteId) {
    where.instituteId = validId(query.instituteId);
  }

  if (query.search?.trim()) {
    const search = query.search.trim();

    where.OR = [
      { ticketNumber: { contains: search } },
      { subject: { contains: search } },
      { description: { contains: search } },
      {
        institute: {
          is: {
            name: { contains: search },
          },
        },
      },
    ];
  }

  const [tickets, total] = await Promise.all([
    prisma.supportTicket.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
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
        _count: {
          select: {
            replies: true,
          },
        },
      },
    }),

    prisma.supportTicket.count({ where }),
  ]);

  return {
    tickets,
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

// Get ticket details
export const getSupportTicketByIdService = async (id) => {
  const ticketId = validId(id);

  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: ticketInclude,
  });

  if (!ticket) {
    throw new Error("Support ticket not found.");
  }

  return ticket;
};

// Update ticket status
export const updateSupportTicketStatusService = async (
  id,
  status,
  superAdminId,
) => {
  const ticketId = validId(id);

  if (!STATUSES.includes(status)) {
    throw new Error("Invalid ticket status.");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.supportTicket.findUnique({
      where: { id: ticketId },
    });

    if (!existing) {
      throw new Error("Support ticket not found.");
    }

    const updated = await tx.supportTicket.update({
      where: { id: ticketId },
      data: {
        status,
        resolvedAt:
          status === "RESOLVED" || status === "CLOSED"
            ? existing.resolvedAt || new Date()
            : null,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: Number(superAdminId),
        instituteId: existing.instituteId,
        action: "SUPPORT_TICKET_STATUS_UPDATED",
        entityType: "SupportTicket",
        entityId: String(ticketId),
        description: `Ticket ${existing.ticketNumber} status changed from ${existing.status} to ${status}.`,
      },
    });

    return updated;
  });
};

// Update ticket priority
export const updateSupportTicketPriorityService = async (
  id,
  priority,
  superAdminId,
) => {
  const ticketId = validId(id);

  if (!PRIORITIES.includes(priority)) {
    throw new Error("Invalid ticket priority.");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.supportTicket.findUnique({
      where: { id: ticketId },
    });

    if (!existing) {
      throw new Error("Support ticket not found.");
    }

    const updated = await tx.supportTicket.update({
      where: { id: ticketId },
      data: { priority },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: Number(superAdminId),
        instituteId: existing.instituteId,
        action: "SUPPORT_TICKET_PRIORITY_UPDATED",
        entityType: "SupportTicket",
        entityId: String(ticketId),
        description: `Ticket ${existing.ticketNumber} priority changed to ${priority}.`,
      },
    });

    return updated;
  });
};

// Assign ticket to Super Admin
export const assignSupportTicketService = async (
  id,
  assignedToId,
  superAdminId,
) => {
  const ticketId = validId(id);
  const assigneeId = validId(assignedToId);

  const assignee = await prisma.superAdmin.findUnique({
    where: { id: assigneeId },
    select: { id: true, name: true, isActive: true },
  });

  if (!assignee || !assignee.isActive) {
    throw new Error("Active Super Admin assignee not found.");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.supportTicket.findUnique({
      where: { id: ticketId },
    });

    if (!existing) {
      throw new Error("Support ticket not found.");
    }

    const updated = await tx.supportTicket.update({
      where: { id: ticketId },
      data: { assignedToId: assigneeId },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: Number(superAdminId),
        instituteId: existing.instituteId,
        action: "SUPPORT_TICKET_ASSIGNED",
        entityType: "SupportTicket",
        entityId: String(ticketId),
        description: `Ticket ${existing.ticketNumber} assigned to ${assignee.name}.`,
      },
    });

    return updated;
  });
};

// Add reply or internal note
export const addSupportTicketReplyService = async (id, data, superAdminId) => {
  const ticketId = validId(id);
  const message = String(data.message || "").trim();
  const isInternal = data.isInternal === true;

  if (!message || message.length > 10000) {
    throw new Error(
      "Reply message is required and cannot exceed 10000 characters.",
    );
  }

  return prisma.$transaction(async (tx) => {
    const ticket = await tx.supportTicket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket) {
      throw new Error("Support ticket not found.");
    }

    const reply = await tx.supportTicketReply.create({
      data: {
        ticketId,
        senderType: "SUPER_ADMIN",
        senderId: Number(superAdminId),
        message,
        isInternal,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: Number(superAdminId),
        instituteId: ticket.instituteId,
        action: isInternal
          ? "SUPPORT_TICKET_INTERNAL_NOTE_ADDED"
          : "SUPPORT_TICKET_REPLY_ADDED",
        entityType: "SupportTicket",
        entityId: String(ticketId),
        description: `A ${isInternal ? "private note" : "reply"} was added to ticket ${ticket.ticketNumber}.`,
      },
    });

    return reply;
  });
};

// Get ticket statistics
export const getSupportTicketStatsService = async () => {
  const [total, open, inProgress, waiting, resolved, closed, urgent] =
    await Promise.all([
      prisma.supportTicket.count(),
      prisma.supportTicket.count({ where: { status: "OPEN" } }),
      prisma.supportTicket.count({ where: { status: "IN_PROGRESS" } }),
      prisma.supportTicket.count({ where: { status: "WAITING_FOR_RESPONSE" } }),
      prisma.supportTicket.count({ where: { status: "RESOLVED" } }),
      prisma.supportTicket.count({ where: { status: "CLOSED" } }),
      prisma.supportTicket.count({
        where: {
          priority: "URGENT",
          status: { notIn: ["RESOLVED", "CLOSED"] },
        },
      }),
    ]);

  return {
    total,
    open,
    inProgress,
    waiting,
    resolved,
    closed,
    urgent,
  };
};
