import prisma from "../config/prisma.js";
import { ApiError } from "../lib/ApiError.js";

const validateCourseData = (data, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || data.name !== undefined) {
    if (
      typeof data.name !== "string" ||
      data.name.trim().length < 2 ||
      data.name.trim().length > 100
    ) {
      errors.push("Course name must be between 2 and 100 characters");
    }
  }

  if (data.description !== undefined && data.description !== null) {
    if (
      typeof data.description !== "string" ||
      data.description.length > 1000
    ) {
      errors.push("Description cannot exceed 1000 characters");
    }
  }

  if (data.duration !== undefined) {
    if (
      !Number.isInteger(Number(data.duration)) ||
      Number(data.duration) <= 0
    ) {
      errors.push("Duration must be a positive number");
    }
  }

  if (data.fees !== undefined) {
    if (!Number.isFinite(Number(data.fees)) || Number(data.fees) < 0) {
      errors.push("Fees must be a valid non-negative amount");
    }
  }

  if (errors.length) {
    throw ApiError.badRequest(errors.join(", "));
  }
};

const createAuditLog = async (
  tx,
  instituteId,
  action,
  entityId,
  description,
) => {
  await tx.auditLog.create({
    data: {
      actorType: "INSTITUTE_USER",
      instituteId,
      action,
      entityType: "COURSE",
      entityId: String(entityId),
      description,
    },
  });
};

// CREATE COURSE
export const createInstituteCourseService = async (
  instituteId,
  data,
  userId,
) => {
  validateCourseData(data);

  const name = data.name.trim();

  const existingCourse = await prisma.course.findFirst({
    where: {
      instituteId,
      name: {
        equals: name,
      },
    },
  });

  if (existingCourse) {
    throw ApiError.conflict("A course with this name already exists");
  }

  return prisma.$transaction(async (tx) => {
    const course = await tx.course.create({
      data: {
        instituteId,
        name,
        description: data.description?.trim() || null,
        duration: Number(data.duration),
        fees: Number(data.fees),
        isActive: true,
      },
    });

    await createAuditLog(
      tx,
      instituteId,
      "COURSE_CREATED",
      course.id,
      `Course ${course.name} created`,
    );

    return course;
  });
};

// GET ALL COURSES
export const getInstituteCoursesService = async (instituteId, query = {}) => {
  const { search = "", status = "ALL", page = 1, limit = 10 } = query;

  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));

  const where = {
    instituteId,
    ...(status === "ACTIVE" && { isActive: true }),
    ...(status === "INACTIVE" && { isActive: false }),
    ...(search && {
      OR: [
        { name: { contains: search } },
        { description: { contains: search } },
      ],
    }),
  };

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
      include: {
        _count: {
          select: {
            batches: true,
          },
        },
      },
    }),
    prisma.course.count({ where }),
  ]);

  return {
    courses,
    pagination: {
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  };
};

// GET COURSE BY ID
export const getInstituteCourseByIdService = async (instituteId, courseId) => {
  const course = await prisma.course.findFirst({
    where: {
      id: Number(courseId),
      instituteId,
    },
    include: {
      batches: {
        orderBy: { createdAt: "desc" },
      },
      _count: {
        select: {
          batches: true,
        },
      },
    },
  });

  if (!course) {
    throw ApiError.notFound("Course not found");
  }

  return course;
};

// UPDATE COURSE
export const updateInstituteCourseService = async (
  instituteId,
  courseId,
  data,
) => {
  const id = Number(courseId);

  const existingCourse = await prisma.course.findFirst({
    where: {
      id,
      instituteId,
    },
  });

  if (!existingCourse) {
    throw ApiError.notFound("Course not found");
  }

  validateCourseData(data, true);

  const updateData = {};

  if (data.name !== undefined) {
    updateData.name = data.name.trim();

    const duplicate = await prisma.course.findFirst({
      where: {
        instituteId,
        name: updateData.name,
        NOT: { id },
      },
    });

    if (duplicate) {
      throw ApiError.conflict("A course with this name already exists");
    }
  }

  if (data.description !== undefined) {
    updateData.description = data.description?.trim() || null;
  }

  if (data.duration !== undefined) {
    updateData.duration = Number(data.duration);
  }

  if (data.fees !== undefined) {
    updateData.fees = Number(data.fees);
  }

  return prisma.$transaction(async (tx) => {
    const course = await tx.course.update({
      where: { id },
      data: updateData,
    });

    await createAuditLog(
      tx,
      instituteId,
      "COURSE_UPDATED",
      id,
      `Course ${course.name} updated`,
    );

    return course;
  });
};

// ACTIVATE / DEACTIVATE COURSE
export const updateInstituteCourseStatusService = async (
  instituteId,
  courseId,
  isActive,
) => {
  const id = Number(courseId);

  if (typeof isActive !== "boolean") {
    throw ApiError.badRequest("isActive must be true or false");
  }

  const existingCourse = await prisma.course.findFirst({
    where: {
      id,
      instituteId,
    },
  });

  if (!existingCourse) {
    throw ApiError.notFound("Course not found");
  }

  return prisma.$transaction(async (tx) => {
    const course = await tx.course.update({
      where: { id },
      data: { isActive },
    });

    await createAuditLog(
      tx,
      instituteId,
      isActive ? "COURSE_ACTIVATED" : "COURSE_DEACTIVATED",
      id,
      `Course ${course.name} ${isActive ? "activated" : "deactivated"}`,
    );

    return course;
  });
};
