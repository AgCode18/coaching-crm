import bcrypt from "bcryptjs";
import crypto from "crypto";

import prisma from "../config/prisma.js";
import { ApiError } from "../lib/ApiError.js";

// Generate temporary password
const generateTemporaryPassword = () => {
  return crypto.randomBytes(9).toString("base64url");
};

// Create Staff
export const createInstituteStaffService = async (
  instituteId,
  data,
  createdBy,
) => {
  if (!instituteId) {
    throw ApiError.badRequest("Institute ID is required");
  }

  const { name, email, phone } = data;

  if (!name || !email) {
    throw ApiError.badRequest("Name and email are required");
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw ApiError.badRequest("Please provide a valid email address");
  }

  if (name.trim().length < 2) {
    throw ApiError.badRequest("Name must contain at least 2 characters");
  }

  if (phone && !/^[0-9+\-\s()]{7,20}$/.test(phone)) {
    throw ApiError.badRequest("Please provide a valid phone number");
  }

  const institute = await prisma.institute.findUnique({
    where: { id: instituteId },
    select: { id: true },
  });

  if (!institute) {
    throw ApiError.notFound("Institute not found");
  }

  const existingUser = await prisma.user.findUnique({
    where: {
      instituteId_email: {
        instituteId,
        email: normalizedEmail,
      },
    },
  });

  if (existingUser) {
    throw ApiError.conflict(
      "A user with this email already exists in your institute",
    );
  }

  const temporaryPassword = generateTemporaryPassword();
  const hashedPassword = await bcrypt.hash(temporaryPassword, 12);

  const staff = await prisma.$transaction(async (tx) => {
    const newStaff = await tx.user.create({
      data: {
        instituteId,
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: "STAFF",
        isActive: true,
        mustChangePassword: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        instituteId: true,
        isActive: true,
        createdAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId,
        action: "CREATE",
        entityType: "STAFF",
        entityId: String(newStaff.id),
        description: `Staff account created: ${newStaff.name}`,
      },
    });

    return newStaff;
  });

  return {
    staff,
    temporaryPassword,
  };
};

// Get All Staff
export const getInstituteStaffService = async (instituteId, query = {}) => {
  if (!instituteId) {
    throw ApiError.badRequest("Institute ID is required");
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

  const skip = (page - 1) * limit;

  const where = {
    instituteId,
    role: "STAFF",
  };

  if (query.status === "ACTIVE") {
    where.isActive = true;
  } else if (query.status === "INACTIVE") {
    where.isActive = false;
  }

  if (query.search?.trim()) {
    const search = query.search.trim();

    where.OR = [
      {
        name: {
          contains: search,
        },
      },
      {
        email: {
          contains: search,
        },
      },
    ];
  }

  const [staff, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        mustChangePassword: true,
        lastLoginAt: true,
        createdAt: true,
      },
    }),

    prisma.user.count({ where }),
  ]);

  return {
    staff,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get Staff By ID
export const getInstituteStaffByIdService = async (instituteId, staffId) => {
  const staff = await prisma.user.findFirst({
    where: {
      id: staffId,
      instituteId,
      role: "STAFF",
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!staff) {
    throw ApiError.notFound("Staff member not found");
  }

  return staff;
};

// Update Staff
export const updateInstituteStaffService = async (
  instituteId,
  staffId,
  data,
) => {
  const staff = await prisma.user.findFirst({
    where: {
      id: staffId,
      instituteId,
      role: "STAFF",
    },
  });

  if (!staff) {
    throw ApiError.notFound("Staff member not found");
  }

  const updateData = {};

  if (data.name !== undefined) {
    const name = data.name.trim();

    if (name.length < 2) {
      throw ApiError.badRequest("Name must contain at least 2 characters");
    }

    updateData.name = name;
  }

  if (data.email !== undefined) {
    const email = data.email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw ApiError.badRequest("Please provide a valid email address");
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        instituteId,
        email,
        NOT: {
          id: staffId,
        },
      },
    });

    if (existingUser) {
      throw ApiError.conflict(
        "This email is already used by another institute user",
      );
    }

    updateData.email = email;
  }

  if (data.phone !== undefined) {
    // Phone is not currently a field in the User Prisma model.
    throw ApiError.badRequest(
      "Phone number is not supported by the current User model",
    );
  }

  if (Object.keys(updateData).length === 0) {
    throw ApiError.badRequest("No valid fields provided for update");
  }

  return prisma.$transaction(async (tx) => {
    const updatedStaff = await tx.user.update({
      where: {
        id: staffId,
      },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId,
        action: "UPDATE",
        entityType: "STAFF",
        entityId: String(staffId),
        description: `Staff account updated: ${updatedStaff.name}`,
      },
    });

    return updatedStaff;
  });
};

// Activate / Deactivate Staff
export const updateInstituteStaffStatusService = async (
  instituteId,
  staffId,
  isActive,
) => {
  if (typeof isActive !== "boolean") {
    throw ApiError.badRequest("isActive must be a boolean");
  }

  const staff = await prisma.user.findFirst({
    where: {
      id: staffId,
      instituteId,
      role: "STAFF",
    },
  });

  if (!staff) {
    throw ApiError.notFound("Staff member not found");
  }

  if (staff.isActive === isActive) {
    throw ApiError.badRequest(
      `Staff member is already ${isActive ? "active" : "inactive"}`,
    );
  }

  return prisma.$transaction(async (tx) => {
    const updatedStaff = await tx.user.update({
      where: {
        id: staffId,
      },
      data: {
        isActive,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId,
        action: "UPDATE",
        entityType: "STAFF",
        entityId: String(staffId),
        description: `Staff account ${isActive ? "activated" : "deactivated"}: ${updatedStaff.name}`,
      },
    });

    return updatedStaff;
  });
};
