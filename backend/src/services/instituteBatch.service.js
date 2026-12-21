import prisma from "../config/prisma.js";
import ApiError from "../lib/ApiError.js";

/* ===================== VALIDATE ID ===================== */

const validateId = (value, field = "ID") => {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw ApiError.badRequest(`Invalid ${field}`);
  }

  return id;
};

/* ===================== VERIFY INSTITUTE ===================== */

const verifyInstitute = async (instituteId) => {
  const id = validateId(instituteId, "institute ID");

  const institute = await prisma.institute.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      status: true,
    },
  });

  if (!institute) {
    throw ApiError.notFound("Institute not found");
  }

  return institute;
};

/* ===================== VERIFY COURSE ===================== */

const verifyCourse = async (instituteId, courseId) => {
  const id = validateId(courseId, "course ID");

  const course = await prisma.course.findFirst({
    where: {
      id,
      instituteId,
    },
  });

  if (!course) {
    throw ApiError.notFound(
      "Course not found in this institute"
    );
  }

  return course;
};

/* ===================== VALIDATE DATE ===================== */

const parseDate = (value, field) => {
  if (value === null || value === "") {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw ApiError.badRequest(`Invalid ${field}`);
  }

  return date;
};

/* ===================== VALIDATE BATCH DATA ===================== */

const validateBatchData = (data, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || data.name !== undefined) {
    if (
      typeof data.name !== "string" ||
      data.name.trim().length < 2 ||
      data.name.trim().length > 100
    ) {
      errors.push(
        "Batch name must be between 2 and 100 characters"
      );
    }
  }

  if (!isUpdate || data.courseId !== undefined) {
    if (
      !Number.isSafeInteger(Number(data.courseId)) ||
      Number(data.courseId) <= 0
    ) {
      errors.push("Valid course ID is required");
    }
  }

  if (
    data.description !== undefined &&
    data.description !== null
  ) {
    if (
      typeof data.description !== "string" ||
      data.description.length > 1000
    ) {
      errors.push(
        "Description cannot exceed 1000 characters"
      );
    }
  }

  if (data.capacity !== undefined) {
    if (
      !Number.isInteger(Number(data.capacity)) ||
      Number(data.capacity) <= 0
    ) {
      errors.push("Capacity must be a positive integer");
    }
  }

  for (const field of ["startTime", "endTime"]) {
    if (
      data[field] !== undefined &&
      data[field] !== null &&
      data[field] !== ""
    ) {
      if (
        typeof data[field] !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(data[field])
      ) {
        errors.push(`${field} must be in HH:mm format`);
      }
    }
  }

  if (errors.length) {
    throw ApiError.badRequest(errors.join(", "));
  }
};

/* ===================== AUDIT LOG ===================== */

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
      entityType: "BATCH",
      entityId: Number(entityId),
      description,
    },
  });
};

/* ===================== BATCH INCLUDE ===================== */

const batchInclude = {
  course: {
    select: {
      id: true,
      name: true,
      duration: true,
      fees: true,
      isActive: true,
    },
  },
};

/* ===================== CREATE BATCH ===================== */

export const createInstituteBatchService = async (
  instituteId,
  data,
  userId
) => {
  const institute = await verifyInstitute(instituteId);

  instituteId = institute.id;

  validateBatchData(data);

  const courseId = validateId(data.courseId, "course ID");

  const course = await verifyCourse(
    instituteId,
    courseId
  );

  if (!course.isActive) {
    throw ApiError.badRequest(
      "Cannot create a batch for an inactive course"
    );
  }

  const name = data.name.trim();

  const startDate = data.startDate
    ? parseDate(data.startDate, "start date")
    : null;

  const endDate = data.endDate
    ? parseDate(data.endDate, "end date")
    : null;

  if (startDate && endDate && endDate < startDate) {
    throw ApiError.badRequest(
      "End date cannot be before start date"
    );
  }

  const existingBatch = await prisma.batch.findFirst({
    where: {
      instituteId,
      courseId,
      name,
    },
  });

  if (existingBatch) {
    throw ApiError.conflict(
      "A batch with this name already exists in this course"
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const batch = await tx.batch.create({
        data: {
          instituteId,
          courseId,
          name,
          description: data.description?.trim() || null,
          startDate,
          endDate,
          startTime: data.startTime?.trim() || null,
          endTime: data.endTime?.trim() || null,
          capacity: Number(data.capacity ?? 30),
          isActive: true,
        },
        include: batchInclude,
      });

      await createAuditLog(
        tx,
        instituteId,
        "BATCH_CREATED",
        batch.id,
        `Batch ${batch.name} created`
      );

      return batch;
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw ApiError.conflict(
        "A batch with this name already exists in this course"
      );
    }

    throw error;
  }
};

/* ===================== GET ALL BATCHES ===================== */

export const getInstituteBatchesService = async (
  instituteId,
  query = {}
) => {
  const institute = await verifyInstitute(instituteId);

  instituteId = institute.id;

  const {
    search = "",
    status = "ALL",
    courseId,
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
    !["ALL", "ACTIVE", "INACTIVE"].includes(
      normalizedStatus
    )
  ) {
    throw ApiError.badRequest("Invalid batch status");
  }

  const where = {
    instituteId,

    ...(normalizedStatus === "ACTIVE" && {
      isActive: true,
    }),

    ...(normalizedStatus === "INACTIVE" && {
      isActive: false,
    }),
  };

  if (
    courseId !== undefined &&
    courseId !== "" &&
    String(courseId).toUpperCase() !== "ALL"
  ) {
    where.courseId = validateId(courseId, "course ID");
  }

  if (searchTerm) {
    where.OR = [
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
      {
        course: {
          name: {
            contains: searchTerm,
          },
        },
      },
    ];
  }

  const [batches, total] = await Promise.all([
    prisma.batch.findMany({
      where,
      include: batchInclude,
      orderBy: {
        createdAt: "desc",
      },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    }),

    prisma.batch.count({ where }),
  ]);

  return {
    batches,

    pagination: {
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
    },

    available: true,
    message: "Batches fetched successfully",
  };
};

/* ===================== GET BATCH BY ID ===================== */

export const getInstituteBatchByIdService = async (
  instituteId,
  batchId
) => {
  const institute = await verifyInstitute(instituteId);

  instituteId = institute.id;

  const id = validateId(batchId, "batch ID");

  const batch = await prisma.batch.findFirst({
    where: {
      id,
      instituteId,
    },
    include: batchInclude,
  });

  if (!batch) {
    throw ApiError.notFound("Batch not found");
  }

  return batch;
};

/* ===================== UPDATE BATCH ===================== */

export const updateInstituteBatchService = async (
  instituteId,
  batchId,
  data
) => {
  const institute = await verifyInstitute(instituteId);

  instituteId = institute.id;

  const id = validateId(batchId, "batch ID");

  const existingBatch = await prisma.batch.findFirst({
    where: {
      id,
      instituteId,
    },
  });

  if (!existingBatch) {
    throw ApiError.notFound("Batch not found");
  }

  validateBatchData(data, true);

  const updateData = {};

  if (data.courseId !== undefined) {
    const courseId = validateId(
      data.courseId,
      "course ID"
    );

    const course = await verifyCourse(
      instituteId,
      courseId
    );

    if (!course.isActive) {
      throw ApiError.badRequest(
        "Cannot assign batch to an inactive course"
      );
    }

    updateData.courseId = courseId;
  }

  if (data.name !== undefined) {
    updateData.name = data.name.trim();
  }

  if (data.description !== undefined) {
    updateData.description =
      data.description?.trim() || null;
  }

  if (data.startDate !== undefined) {
    updateData.startDate = parseDate(
      data.startDate,
      "start date"
    );
  }

  if (data.endDate !== undefined) {
    updateData.endDate = parseDate(
      data.endDate,
      "end date"
    );
  }

  if (data.startTime !== undefined) {
    updateData.startTime =
      data.startTime?.trim() || null;
  }

  if (data.endTime !== undefined) {
    updateData.endTime =
      data.endTime?.trim() || null;
  }

  if (data.capacity !== undefined) {
    updateData.capacity = Number(data.capacity);
  }

  const finalStartDate =
    updateData.startDate !== undefined
      ? updateData.startDate
      : existingBatch.startDate;

  const finalEndDate =
    updateData.endDate !== undefined
      ? updateData.endDate
      : existingBatch.endDate;

  if (
    finalStartDate &&
    finalEndDate &&
    finalEndDate < finalStartDate
  ) {
    throw ApiError.badRequest(
      "End date cannot be before start date"
    );
  }

  const finalName =
    updateData.name ?? existingBatch.name;

  const finalCourseId =
    updateData.courseId ?? existingBatch.courseId;

  const duplicate = await prisma.batch.findFirst({
    where: {
      instituteId,
      courseId: finalCourseId,
      name: finalName,
      NOT: {
        id,
      },
    },
  });

  if (duplicate) {
    throw ApiError.conflict(
      "A batch with this name already exists in this course"
    );
  }

  if (Object.keys(updateData).length === 0) {
    throw ApiError.badRequest(
      "No valid fields provided for update"
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const batch = await tx.batch.update({
        where: {
          id,
          instituteId,
        },
        data: updateData,
        include: batchInclude,
      });

      await createAuditLog(
        tx,
        instituteId,
        "BATCH_UPDATED",
        batch.id,
        `Batch ${batch.name} updated`
      );

      return batch;
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw ApiError.conflict(
        "A batch with this name already exists in this course"
      );
    }

    throw error;
  }
};

/* ===================== UPDATE BATCH STATUS ===================== */

export const updateInstituteBatchStatusService = async (
  instituteId,
  batchId,
  isActive
) => {
  const institute = await verifyInstitute(instituteId);

  instituteId = institute.id;

  const id = validateId(batchId, "batch ID");

  if (typeof isActive !== "boolean") {
    throw ApiError.badRequest(
      "isActive must be true or false"
    );
  }

  const existingBatch = await prisma.batch.findFirst({
    where: {
      id,
      instituteId,
    },
    include: batchInclude,
  });

  if (!existingBatch) {
    throw ApiError.notFound("Batch not found");
  }

  if (isActive && !existingBatch.course.isActive) {
    throw ApiError.badRequest(
      "Cannot activate a batch belonging to an inactive course"
    );
  }

  if (existingBatch.isActive === isActive) {
    return existingBatch;
  }

  return prisma.$transaction(async (tx) => {
    const batch = await tx.batch.update({
      where: {
        id,
        instituteId,
      },
      data: {
        isActive,
      },
      include: batchInclude,
    });

    await createAuditLog(
      tx,
      instituteId,
      isActive
        ? "BATCH_ACTIVATED"
        : "BATCH_DEACTIVATED",
      batch.id,
      `Batch ${batch.name} ${isActive ? "activated" : "deactivated"
      }`
    );

    return batch;
  });
};