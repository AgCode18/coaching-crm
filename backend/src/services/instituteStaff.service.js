import bcrypt from "bcryptjs";
import crypto from "crypto";

import prisma from "../config/prisma.js";
import ApiError from "../lib/ApiError.js";

// --------------------------------------------------
// Common Helpers
// --------------------------------------------------

const validateId = (value, field = "ID") => {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw ApiError.badRequest(`Invalid ${field}`);
  }

  return id;
};

// Generate temporary password
const generateTemporaryPassword = () => {
  return crypto.randomBytes(9).toString("base64url");
};

// --------------------------------------------------
// Create Staff
// --------------------------------------------------

export const createInstituteStaffService = async (
  instituteId,
  data,
  createdBy,
) => {
  instituteId = validateId(instituteId, "institute ID");

  const { name, email, phone } = data;

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    !name.trim() ||
    !email.trim()
  ) {
    throw ApiError.badRequest("Name and email are required");
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw ApiError.badRequest(
      "Please provide a valid email address",
    );
  }

  if (normalizedName.length < 2) {
    throw ApiError.badRequest(
      "Name must contain at least 2 characters",
    );
  }

  if (normalizedName.length > 120) {
    throw ApiError.badRequest(
      "Name cannot exceed 120 characters",
    );
  }

  if (normalizedEmail.length > 150) {
    throw ApiError.badRequest(
      "Email cannot exceed 150 characters",
    );
  }

  if (phone && !/^[0-9+\-\s()]{7,20}$/.test(phone)) {
    throw ApiError.badRequest(
      "Please provide a valid phone number",
    );
  }

  const institute = await prisma.institute.findUnique({
    where: {
      id: instituteId,
    },
    select: {
      id: true,
    },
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

  const hashedPassword = await bcrypt.hash(
    temporaryPassword,
    12,
  );

  try {
    const staff = await prisma.$transaction(async (tx) => {
      const newStaff = await tx.user.create({
        data: {
          instituteId,
          name: normalizedName,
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

      // Create audit log
      await tx.auditLog.create({
        data: {
          actorType: "INSTITUTE_USER",
          instituteId,
          action: "CREATE",
          entityType: "STAFF",
          entityId: newStaff.id,
          description: `Staff account created: ${newStaff.name}`,
        },
      });

      return newStaff;
    });

    return {
      staff,
      temporaryPassword,
    };
  } catch (error) {
    if (error.code === "P2002") {
      throw ApiError.conflict(
        "A user with this email already exists in your institute",
      );
    }

    throw error;
  }
};

// --------------------------------------------------
// Get All Staff
// --------------------------------------------------

export const getInstituteStaffService = async (
  instituteId,
  query = {},
) => {
  instituteId = validateId(instituteId, "institute ID");

  const page = Math.max(
    1,
    parseInt(query.page, 10) || 1,
  );

  const limit = Math.min(
    100,
    Math.max(1, parseInt(query.limit, 10) || 10),
  );

  const skip = (page - 1) * limit;

  const where = {
    instituteId,
    role: "STAFF",
  };

  // Status filter
  const status = String(
    query.status || "ALL",
  ).toUpperCase();

  if (status === "ACTIVE") {
    where.isActive = true;
  } else if (status === "INACTIVE") {
    where.isActive = false;
  }

  // Search filter
  const search = String(query.search || "").trim();

  if (search) {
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

    prisma.user.count({
      where,
    }),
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

// --------------------------------------------------
// Get Staff By ID
// --------------------------------------------------

export const getInstituteStaffByIdService = async (
  instituteId,
  staffId,
) => {
  instituteId = validateId(instituteId, "institute ID");
  staffId = validateId(staffId, "staff ID");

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

// --------------------------------------------------
// Update Staff
// --------------------------------------------------

export const updateInstituteStaffService = async (
  instituteId,
  staffId,
  data,
) => {
  instituteId = validateId(instituteId, "institute ID");
  staffId = validateId(staffId, "staff ID");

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

  // Update name
  if (data.name !== undefined) {
    if (typeof data.name !== "string") {
      throw ApiError.badRequest("Invalid staff name");
    }

    const name = data.name.trim();

    if (name.length < 2) {
      throw ApiError.badRequest(
        "Name must contain at least 2 characters",
      );
    }

    if (name.length > 120) {
      throw ApiError.badRequest(
        "Name cannot exceed 120 characters",
      );
    }

    updateData.name = name;
  }

  // Update email
  if (data.email !== undefined) {
    if (typeof data.email !== "string") {
      throw ApiError.badRequest("Invalid email address");
    }

    const email = data.email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw ApiError.badRequest(
        "Please provide a valid email address",
      );
    }

    if (email.length > 150) {
      throw ApiError.badRequest(
        "Email cannot exceed 150 characters",
      );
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

  // Phone is not available in the current User model
  if (data.phone !== undefined) {
    throw ApiError.badRequest(
      "Phone number is not supported by the current User model",
    );
  }

  if (Object.keys(updateData).length === 0) {
    throw ApiError.badRequest(
      "No valid fields provided for update",
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const updatedStaff = await tx.user.update({
        where: {
          id: staffId,
          instituteId,
          role: "STAFF",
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

      // Create audit log
      await tx.auditLog.create({
        data: {
          actorType: "INSTITUTE_USER",
          instituteId,
          action: "UPDATE",
          entityType: "STAFF",
          entityId: updatedStaff.id,
          description: `Staff account updated: ${updatedStaff.name}`,
        },
      });

      return updatedStaff;
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw ApiError.conflict(
        "This email is already used by another institute user",
      );
    }

    if (error.code === "P2025") {
      throw ApiError.notFound("Staff member not found");
    }

    throw error;
  }
};

// --------------------------------------------------
// Activate / Deactivate Staff
// --------------------------------------------------

export const updateInstituteStaffStatusService = async (
  instituteId,
  staffId,
  isActive,
) => {
  instituteId = validateId(instituteId, "institute ID");
  staffId = validateId(staffId, "staff ID");

  if (typeof isActive !== "boolean") {
    throw ApiError.badRequest(
      "isActive must be a boolean",
    );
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
      `Staff member is already ${isActive ? "active" : "inactive"
      }`,
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const updatedStaff = await tx.user.update({
        where: {
          id: staffId,
          instituteId,
          role: "STAFF",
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

      // Create audit log
      await tx.auditLog.create({
        data: {
          actorType: "INSTITUTE_USER",
          instituteId,
          action: "UPDATE",
          entityType: "STAFF",
          entityId: updatedStaff.id,

          description: `Staff account ${isActive ? "activated" : "deactivated"
            }: ${updatedStaff.name}`,
        },
      });

      return updatedStaff;
    });
  } catch (error) {
    if (error.code === "P2025") {
      throw ApiError.notFound("Staff member not found");
    }

    throw error;
  }
};