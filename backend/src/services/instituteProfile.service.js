import prisma from "../config/prisma.js";
import { ApiError } from "../lib/ApiError.js";

// Get Institute Profile
export const getInstituteProfileDetailsService = async (instituteId) => {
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
      address: true,
      city: true,
      state: true,
      instituteType: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!institute) {
    throw ApiError.notFound("Institute not found");
  }

  return institute;
};

// Update Institute Profile
export const updateInstituteProfileService = async (
  instituteId,
  data,
  userId,
) => {
  if (!instituteId) {
    throw ApiError.badRequest("Institute ID is required");
  }

  const institute = await prisma.institute.findUnique({
    where: {
      id: instituteId,
    },
  });

  if (!institute) {
    throw ApiError.notFound("Institute not found");
  }

  const allowedFields = ["name", "email", "phone", "address", "city", "state"];

  const updateData = {};

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      updateData[field] =
        typeof data[field] === "string" ? data[field].trim() : data[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw ApiError.badRequest("No valid profile fields provided for update");
  }

  if (updateData.name !== undefined && updateData.name.length < 2) {
    throw ApiError.badRequest(
      "Institute name must contain at least 2 characters",
    );
  }

  if (
    updateData.email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updateData.email)
  ) {
    throw ApiError.badRequest("Please provide a valid email address");
  }

  if (updateData.phone && !/^[0-9+\-\s()]{7,20}$/.test(updateData.phone)) {
    throw ApiError.badRequest("Please provide a valid phone number");
  }

  const updatedInstitute = await prisma.$transaction(async (tx) => {
    const updated = await tx.institute.update({
      where: {
        id: instituteId,
      },
      data: updateData,
      select: {
        id: true,
        name: true,
        instituteCode: true,
        slug: true,
        email: true,
        phone: true,
        address: true,
        city: true,
        state: true,
        instituteType: true,
        status: true,
        updatedAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        superAdminId: null,
        instituteId,
        action: "UPDATE",
        entityType: "INSTITUTE_PROFILE",
        entityId: String(instituteId),
        description: "Institute profile updated",
      },
    });

    return updated;
  });

  return updatedInstitute;
};
