
import prisma from "../config/prisma.js";
import { ApiError } from "../lib/ApiError.js";

const validateBatchData = (data, isUpdate = false) => {
  const errors = [];

  if (!isUpdate || data.name !== undefined) {
    if (
      typeof data.name !== "string" ||
      data.name.trim().length < 2 ||
      data.name.trim().length > 100
    ) {
      errors.push("Batch name must be between 2 and 100 characters");
    }
  }

  if (!isUpdate || data.courseId !== undefined) {
    const courseId = Number(data.courseId);

    if (!Number.isInteger(courseId) || courseId <= 0) {
      errors.push("A valid courseId is required");
    }
  }

  if (data.startDate !== undefined) {
    const date = new Date(data.startDate);

    if (Number.isNaN(date.getTime())) {
      errors.push("Invalid batch start date");
    }
  }

  if (data.endDate !== undefined) {
    const date = new Date(data.endDate);

    if (Number.isNaN(date.getTime())) {
      errors.push("Invalid batch end date");
    }
  }

  if (data.startDate && data.endDate) {
    if (new Date(data.endDate) <= new Date(data.startDate)) {
      errors.push("End date must be after start date");
    }
  }

  if (data.maxStudents !== undefined) {
    const maxStudents = Number(data.maxStudents);

    if (!Number.isInteger(maxStudents) || maxStudents <= 0) {
      errors.push("Maximum students must be a positive integer");
    }
  }

  if (data.startTime !== undefined && data.startTime !== null) {
    if (
      typeof data.startTime !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.startTime)
    ) {
      errors.push("Start time must be in HH:mm format");
    }
  }

  if (data.endTime !== undefined && data.endTime !== null) {
    if (
      typeof data.endTime !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.endTime)
    ) {
      errors.push("End time must be in HH:mm format");
    }
  }

  if (
    data.startTime &&
    data.endTime &&
    data.endTime <= data.startTime
  ) {
    errors.push("End time must be after start time");
  }

  if (data.days !== undefined && !Array.isArray(data.days)) {
    errors.push("Days must be an array");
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
  description
) => {
  await tx.auditLog.create({
    data: {
      actorType: "INSTITUTE_USER",
      instituteId,
      action,
      entityType: "BATCH",
      entityId: String(entityId),
      description,
    },
  });
};

// VERIFY COURSE OWNERSHIP
const getInstituteCourse = async (instituteId, courseId) => {
  const course = await prisma.course.findFirst({
    where: {
      id: Number(courseId),
      instituteId,
      isActive: true,
    },
  });

  if (!course) {
    throw ApiError.badRequest(
      "Selected course does not exist or is inactive"
    );
  }

  return course;
};

// CREATE BATCH
export const createInstituteBatchService = async (
  instituteId,
  data,
  userId
) => {
  validateBatchData(data);

  const courseId = Number(data.courseId);

  await getInstituteCourse(instituteId, courseId);

  const batchName = data.name.trim();

  const existingBatch = await prisma.batch.findFirst({
    where: {
      instituteId,
      courseId,
      name: batchName,
    },
  });

  if (existingBatch) {
    throw ApiError.conflict(
      "A batch with this name already exists for this course"
    );
  }

  const startDate = data.startDate
    ? new Date(data.startDate)
    : null;

  const endDate = data.endDate
    ? new Date(data.endDate)
    : null;

  return prisma.$transaction(async (tx) => {
    const batch = await tx.batch.create({
      data: {
        instituteId,
        courseId,
        name: batchName,
        startDate,
        endDate,
        startTime: data.startTime || null,
        endTime: data.endTime || null,
        days: data.days || [],
        maxStudents: data.maxStudents
          ? Number(data.maxStudents)
          : null,
        description: data.description?.trim() || null,
        isActive: true,
      },
      include: {
        course: {
          select: {
            id: true,
            name: true,
            fees: true,
          },
        },
      },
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
};

// GET ALL BATCHES
export const getInstituteBatchesService = async (
  instituteId,
  query = {}
) => {
  const {
    search = "",
    status = "ALL",
    courseId,
    page = 1,
    limit = 10,
  } = query;

  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));

  const where = {
    instituteId,

    ...(status === "ACTIVE" && {
      isActive: true,
    }),

    ...(status === "INACTIVE" && {
      isActive: false,
    }),

    ...(courseId && {
      courseId: Number(courseId),
    }),

    ...(search && {
      OR: [
        {
          name: {
            contains: search,
          },
        },
        {
          course: {
            name: {
              contains: search,
            },
          },
        },
      ],
    }),
  };

  const [batches, total] = await Promise.all([
    prisma.batch.findMany({
      where,
      include: {
        course: {
          select: {
            id: true,
            name: true,
            fees: true,
          },
        },
        _count: {
          select: {
            students: true,
          },
        },
      },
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
  };
};

// GET BATCH BY ID
export const getInstituteBatchByIdService = async (
  instituteId,
  batchId
) => {
  const batch = await prisma.batch.findFirst({
    where: {
      id: Number(batchId),
      instituteId,
    },
    include: {
      course: true,
      students: {
        select: {
          id: true,
          admissionNumber: true,
          name: true,
          phone: true,
          status: true,
        },
      },
      _count: {
        select: {
          students: true,
        },
      },
    },
  });

  if (!batch) {
    throw ApiError.notFound("Batch not found");
  }

  return batch;
};

// UPDATE BATCH
export const updateInstituteBatchService = async (
  instituteId,
  batchId,
  data
) => {
  const id = Number(batchId);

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

  if (data.name !== undefined) {
    updateData.name = data.name.trim();
  }

  if (data.courseId !== undefined) {
    const courseId = Number(data.courseId);

    await getInstituteCourse(instituteId, courseId);

    updateData.courseId = courseId;
  }

  if (data.startDate !== undefined) {
    updateData.startDate = data.startDate
      ? new Date(data.startDate)
      : null;
  }

  if (data.endDate !== undefined) {
    updateData.endDate = data.endDate
      ? new Date(data.endDate)
      : null;
  }

  if (data.startTime !== undefined) {
    updateData.startTime = data.startTime || null;
  }

  if (data.endTime !== undefined) {
    updateData.endTime = data.endTime || null;
  }

  if (data.days !== undefined) {
    updateData.days = data.days;
  }

  if (data.maxStudents !== undefined) {
    updateData.maxStudents = Number(data.maxStudents);
  }

  if (data.description !== undefined) {
    updateData.description = data.description?.trim() || null;
  }

  const nextCourseId = updateData.courseId ?? existingBatch.courseId;
  const nextName = updateData.name ?? existingBatch.name;

  const duplicateBatch = await prisma.batch.findFirst({
    where: {
      instituteId,
      courseId: nextCourseId,
      name: nextName,
      NOT: { id },
    },
  });

  if (duplicateBatch) {
    throw ApiError.conflict(
      "A batch with this name already exists for this course"
    );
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
    finalEndDate <= finalStartDate
  ) {
    throw ApiError.badRequest(
      "End date must be after start date"
    );
  }

  return prisma.$transaction(async (tx) => {
    const batch = await tx.batch.update({
      where: { id },
      data: updateData,
      include: {
        course: {
          select: {
            id: true,
            name: true,
            fees: true,
          },
        },
      },
    });

    await createAuditLog(
      tx,
      instituteId,
      "BATCH_UPDATED",
      id,
      `Batch ${batch.name} updated`
    );

    return batch;
  });
};

// ACTIVATE / DEACTIVATE BATCH
export const updateInstituteBatchStatusService = async (
  instituteId,
  batchId,
  isActive
) => {
  const id = Number(batchId);

  if (typeof isActive !== "boolean") {
    throw ApiError.badRequest("isActive must be true or false");
  }

  const existingBatch = await prisma.batch.findFirst({
    where: {
      id,
      instituteId,
    },
  });

  if (!existingBatch) {
    throw ApiError.notFound("Batch not found");
  }

  return prisma.$transaction(async (tx) => {
    const batch = await tx.batch.update({
      where: { id },
      data: { isActive },
    });

    await createAuditLog(
      tx,
      instituteId,
      isActive ? "BATCH_ACTIVATED" : "BATCH_DEACTIVATED",
      id,
      `Batch ${batch.name} ${
        isActive ? "activated" : "deactivated"
      }`
    );

    return batch;
  });
};
