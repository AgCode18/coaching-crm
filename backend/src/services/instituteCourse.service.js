import prisma from "../config/prisma.js";
import ApiError from "../lib/ApiError.js";

// VALIDATE COURSE DATA
const validateCourseData = (data, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || data.name !== undefined) {
    if (
      typeof data.name !== "string" ||
      data.name.trim().length < 2 ||
      data.name.trim().length > 100
    ) {
      errors.push(
        "Course name must be between 2 and 100 characters"
      );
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

  if (!isUpdate || data.duration !== undefined) {
    if (
      !Number.isInteger(Number(data.duration)) ||
      Number(data.duration) <= 0
    ) {
      errors.push("Duration must be a positive integer");
    }
  }

  if (!isUpdate || data.fees !== undefined) {
    if (
      data.fees === null ||
      data.fees === "" ||
      !Number.isFinite(Number(data.fees)) ||
      Number(data.fees) < 0
    ) {
      errors.push("Fees must be a valid non-negative amount");
    }
  }

  if (errors.length) {
    throw ApiError.badRequest(errors.join(", "));
  }
};

// VALIDATE ID
const validateId = (value, field) => {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw ApiError.badRequest(`Invalid ${field}`);
  }

  return id;
};

// VERIFY INSTITUTE
const validateInstitute = async (instituteId) => {
  const id = validateId(instituteId, "institute ID");

  const institute = await prisma.institute.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!institute) {
    throw ApiError.notFound("Institute not found");
  }

  return id;
};

// CREATE AUDIT LOG
const createAuditLog = async (
  tx,
  instituteId,
  action,
  entityId,
  description
) => {
  await tx.auditLog.create({
    data: {
      actorType: "INSTITUTE_USER",
      instituteId,
      action,
      entityType: "COURSE",
      entityId: Number(entityId),
      description,
    },
  });
};

// CREATE COURSE
export const createInstituteCourseService = async (
  instituteId,
  data,
  userId
) => {
  instituteId = await validateInstitute(instituteId);

  validateCourseData(data);

  const name = data.name.trim();

  const existingCourse = await prisma.course.findFirst({
    where: {
      instituteId,
      name,
    },
  });

  if (existingCourse) {
    throw ApiError.conflict(
      "A course with this name already exists"
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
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
        `Course ${course.name} created`
      );

      return course;
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw ApiError.conflict(
        "A course with this name already exists"
      );
    }

    throw error;
  }
};

// GET ALL COURSES
export const getInstituteCoursesService = async (
  instituteId,
  query = {}
) => {
  instituteId = await validateInstitute(instituteId);

  const {
    search = "",
    status = "ALL",
    page = 1,
    limit = 10,
  } = query;

  const currentPage = Math.max(
    1,
    parseInt(page, 10) || 1
  );

  const pageSize = Math.min(
    100,
    Math.max(1, parseInt(limit, 10) || 10)
  );

  const normalizedStatus = String(status).toUpperCase();
  const searchTerm = String(search).trim();

  if (
    !["ALL", "ACTIVE", "INACTIVE"].includes(normalizedStatus)
  ) {
    throw ApiError.badRequest("Invalid course status");
  }

  const where = {
    instituteId,

    ...(normalizedStatus === "ACTIVE" && {
      isActive: true,
    }),

    ...(normalizedStatus === "INACTIVE" && {
      isActive: false,
    }),

    ...(searchTerm && {
      OR: [
        {
          name: {
            contains: searchTerm,
          },
        },
        {
          description: {
            contains: searchTerm,
          },
        },
      ],
    }),
  };

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    }),

    prisma.course.count({ where }),
  ]);

  return {
    courses: courses.map((course) => ({
      ...course,
      _count: {
        batches: 0,
      },
    })),

    pagination: {
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
    },

    available: true,
    message: "Courses fetched successfully",
  };
};

// GET COURSE BY ID
export const getInstituteCourseByIdService = async (
  instituteId,
  courseId
) => {
  instituteId = await validateInstitute(instituteId);

  const id = validateId(courseId, "course ID");

  const course = await prisma.course.findFirst({
    where: {
      id,
      instituteId,
    },
  });

  if (!course) {
    throw ApiError.notFound("Course not found");
  }

  return {
    ...course,
    batches: [],
    _count: {
      batches: 0,
    },
  };
};

// UPDATE COURSE
export const updateInstituteCourseService = async (
  instituteId,
  courseId,
  data
) => {
  instituteId = await validateInstitute(instituteId);

  const id = validateId(courseId, "course ID");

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
      throw ApiError.conflict(
        "A course with this name already exists"
      );
    }
  }

  if (data.description !== undefined) {
    updateData.description =
      data.description?.trim() || null;
  }

  if (data.duration !== undefined) {
    updateData.duration = Number(data.duration);
  }

  if (data.fees !== undefined) {
    updateData.fees = Number(data.fees);
  }

  if (Object.keys(updateData).length === 0) {
    throw ApiError.badRequest(
      "No valid fields provided for update"
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const course = await tx.course.update({
        where: {
          id,
          instituteId,
        },
        data: updateData,
      });

      await createAuditLog(
        tx,
        instituteId,
        "COURSE_UPDATED",
        id,
        `Course ${course.name} updated`
      );

      return course;
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw ApiError.conflict(
        "A course with this name already exists"
      );
    }

    throw error;
  }
};

// ACTIVATE / DEACTIVATE COURSE
export const updateInstituteCourseStatusService = async (
  instituteId,
  courseId,
  isActive
) => {
  instituteId = await validateInstitute(instituteId);

  const id = validateId(courseId, "course ID");

  if (typeof isActive !== "boolean") {
    throw ApiError.badRequest(
      "isActive must be true or false"
    );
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

  if (existingCourse.isActive === isActive) {
    return existingCourse;
  }

  return prisma.$transaction(async (tx) => {
    const course = await tx.course.update({
      where: {
        id,
        instituteId,
      },
      data: {
        isActive,
      },
    });

    await createAuditLog(
      tx,
      instituteId,
      isActive
        ? "COURSE_ACTIVATED"
        : "COURSE_DEACTIVATED",
      id,
      `Course ${course.name} ${isActive ? "activated" : "deactivated"
      }`
    );

    return course;
  });
};