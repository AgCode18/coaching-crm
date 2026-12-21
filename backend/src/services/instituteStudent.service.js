import prisma from "../config/prisma.js";
import ApiError from "../lib/ApiError.js";

// --------------------------------------------------
// Constants
// --------------------------------------------------

const allowedStatuses = [
  "ACTIVE",
  "INACTIVE",
  "COMPLETED",
  "DROPPED",
];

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

const getPagination = (query = {}) => {
  const page = Math.max(
    1,
    parseInt(query.page, 10) || 1
  );

  const limit = Math.min(
    100,
    Math.max(1, parseInt(query.limit, 10) || 10)
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

// --------------------------------------------------
// Verify Institute
// --------------------------------------------------

const verifyInstitute = async (instituteId) => {
  const id = validateId(instituteId, "institute ID");

  const institute = await prisma.institute.findUnique({
    where: {
      id,
    },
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

// --------------------------------------------------
// Create Student Admission
// --------------------------------------------------

export const createInstituteStudentService = async (
  instituteId,
  data
) => {
  await verifyInstitute(instituteId);

  throw ApiError.badRequest(
    "Student admission is not available in the current database schema."
  );
};

// --------------------------------------------------
// Get All Students
// --------------------------------------------------

export const getInstituteStudentsService = async (
  instituteId,
  query = {}
) => {
  await verifyInstitute(instituteId);

  const { page, limit } = getPagination(query);

  const status = String(
    query.status || "ALL"
  ).toUpperCase();

  if (
    status !== "ALL" &&
    !allowedStatuses.includes(status)
  ) {
    throw ApiError.badRequest("Invalid student status");
  }

  return {
    students: [],

    pagination: {
      total: 0,
      page,
      limit,
      totalPages: 0,
    },

    summary: {
      total: 0,
      active: 0,
      inactive: 0,
      completed: 0,
      dropped: 0,
    },

    available: false,

    message:
      "Student management is not configured in the current database schema.",
  };
};

// --------------------------------------------------
// Get Student By ID
// --------------------------------------------------

export const getInstituteStudentByIdService = async (
  instituteId,
  studentId
) => {
  await verifyInstitute(instituteId);

  validateId(studentId, "student ID");

  throw ApiError.notFound(
    "Student management is not configured."
  );
};

// --------------------------------------------------
// Update Student
// --------------------------------------------------

export const updateInstituteStudentService = async (
  instituteId,
  studentId,
  data
) => {
  await verifyInstitute(instituteId);

  validateId(studentId, "student ID");

  throw ApiError.badRequest(
    "Student updates are not available in the current database schema."
  );
};

// --------------------------------------------------
// Update Student Status
// --------------------------------------------------

export const updateInstituteStudentStatusService = async (
  instituteId,
  studentId,
  status
) => {
  await verifyInstitute(instituteId);

  validateId(studentId, "student ID");

  if (!allowedStatuses.includes(status)) {
    throw ApiError.badRequest("Invalid student status");
  }

  throw ApiError.badRequest(
    "Student status updates are not available in the current database schema."
  );
};