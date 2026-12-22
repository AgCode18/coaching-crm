import { randomUUID } from "node:crypto";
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

const allowedGenders = [
  "MALE",
  "FEMALE",
  "OTHER",
];

const studentInclude = {
  course: {
    select: {
      id: true,
      name: true,
      duration: true,
      fees: true,
    },
  },

  batch: {
    select: {
      id: true,
      name: true,
      courseId: true,
      startDate: true,
      endDate: true,
      startTime: true,
      endTime: true,
    },
  },
};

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

const optionalId = (value, field) => {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return null;
  }

  return validateId(value, field);
};

const cleanString = (value) => {
  if (value === undefined || value === null) {
    return null;
  }

  return String(value).trim() || null;
};

const parseDate = (value, field) => {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw ApiError.badRequest(`Invalid ${field}`);
  }

  return date;
};

const validateStatus = (value) => {
  const status = String(value || "").toUpperCase();

  if (!allowedStatuses.includes(status)) {
    throw ApiError.badRequest("Invalid student status");
  }

  return status;
};

const validateGender = (value) => {
  if (!value) return null;

  const gender = String(value).toUpperCase();

  if (!allowedGenders.includes(gender)) {
    throw ApiError.badRequest("Invalid gender");
  }

  return gender;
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
      instituteCode: true,
    },
  });

  if (!institute) {
    throw ApiError.notFound("Institute not found");
  }

  return institute;
};

// --------------------------------------------------
// Verify Student
// --------------------------------------------------

const verifyStudent = async (
  instituteId,
  studentId
) => {
  const id = validateId(studentId, "student ID");

  const student = await prisma.student.findFirst({
    where: {
      id,
      instituteId,
    },

    include: studentInclude,
  });

  if (!student) {
    throw ApiError.notFound("Student not found");
  }

  return student;
};

// --------------------------------------------------
// Verify Course and Batch
// --------------------------------------------------

const verifyCourseAndBatch = async (
  instituteId,
  courseId,
  batchId
) => {
  let selectedCourseId = courseId;

  if (batchId) {
    const batch = await prisma.batch.findFirst({
      where: {
        id: batchId,
        instituteId,
        isActive: true,
      },
    });

    if (!batch) {
      throw ApiError.badRequest(
        "Invalid or inactive batch"
      );
    }

    if (
      selectedCourseId &&
      batch.courseId !== selectedCourseId
    ) {
      throw ApiError.badRequest(
        "Selected batch does not belong to the selected course"
      );
    }

    selectedCourseId = batch.courseId;
  }

  if (selectedCourseId) {
    const course = await prisma.course.findFirst({
      where: {
        id: selectedCourseId,
        instituteId,
        isActive: true,
      },
    });

    if (!course) {
      throw ApiError.badRequest(
        "Invalid or inactive course"
      );
    }
  }

  return {
    courseId: selectedCourseId || null,
    batchId: batchId || null,
  };
};

// --------------------------------------------------
// Generate Admission Number
// --------------------------------------------------

const generateAdmissionNumber = (instituteId) => {
  const year = new Date().getFullYear();

  const uniqueCode = randomUUID()
    .replace(/-/g, "")
    .toUpperCase();

  return `STU-${instituteId}-${year}-${uniqueCode}`;
};

// --------------------------------------------------
// Create Student Admission
// --------------------------------------------------

export const createInstituteStudentService = async (
  instituteId,
  data
) => {
  const institute = await verifyInstitute(instituteId);

  if (institute.status !== "ACTIVE") {
    throw ApiError.badRequest(
      "Institute is not active"
    );
  }

  const name = cleanString(
    data.name || data.fullName || data.studentName
  );

  const phone = cleanString(
    data.phone || data.mobile || data.mobileNumber
  );

  const email = cleanString(data.email)?.toLowerCase() || null;

  if (!name) {
    throw ApiError.badRequest(
      "Student name is required"
    );
  }

  if (!phone) {
    throw ApiError.badRequest(
      "Student phone number is required"
    );
  }

  if (
    email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw ApiError.badRequest("Invalid email address");
  }

  const courseId = optionalId(
    data.courseId,
    "course ID"
  );

  const batchId = optionalId(
    data.batchId,
    "batch ID"
  );

  const assignment = await verifyCourseAndBatch(
    institute.id,
    courseId,
    batchId
  );

  const admissionNumber =
    cleanString(data.admissionNumber) ||
    generateAdmissionNumber(institute.id);

  try {
    const student = await prisma.student.create({
      data: {
        instituteId: institute.id,

        admissionNumber,

        name,
        email,
        phone,

        alternatePhone: cleanString(
          data.alternatePhone
        ),

        gender: validateGender(data.gender),

        dateOfBirth: parseDate(
          data.dateOfBirth || data.dob,
          "date of birth"
        ),

        fatherName: cleanString(data.fatherName),
        motherName: cleanString(data.motherName),

        guardianName: cleanString(
          data.guardianName
        ),

        guardianPhone: cleanString(
          data.guardianPhone
        ),

        address: cleanString(data.address),
        city: cleanString(data.city),
        state: cleanString(data.state),
        pincode: cleanString(data.pincode),

        courseId: assignment.courseId,
        batchId: assignment.batchId,

        admissionDate:
          parseDate(
            data.admissionDate,
            "admission date"
          ) || new Date(),

        status: data.status
          ? validateStatus(data.status)
          : "ACTIVE",

        notes: cleanString(
          data.notes || data.remarks
        ),
      },

      include: studentInclude,
    });

    return student;
  } catch (error) {
    if (error.code === "P2002") {
      throw ApiError.badRequest(
        "Admission number already exists"
      );
    }

    throw error;
  }
};

// --------------------------------------------------
// Get All Students
// --------------------------------------------------

export const getInstituteStudentsService = async (
  instituteId,
  query = {}
) => {
  const institute = await verifyInstitute(instituteId);

  const { page, limit, skip } = getPagination(query);

  const status = String(
    query.status || "ALL"
  ).toUpperCase();

  const search = cleanString(query.search);

  const where = {
    instituteId: institute.id,
  };

  // Status Filter
  if (status !== "ALL") {
    where.status = validateStatus(status);
  }

  // Course Filter
  if (
    query.courseId &&
    query.courseId !== "ALL"
  ) {
    where.courseId = validateId(
      query.courseId,
      "course ID"
    );
  }

  // Batch Filter
  if (
    query.batchId &&
    query.batchId !== "ALL"
  ) {
    where.batchId = validateId(
      query.batchId,
      "batch ID"
    );
  }

  // Search Filter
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
      {
        phone: {
          contains: search,
        },
      },
      {
        admissionNumber: {
          contains: search,
        },
      },
      {
        fatherName: {
          contains: search,
        },
      },
    ];
  }

  const [
    students,
    total,
    statusCounts,
  ] = await prisma.$transaction([
    prisma.student.findMany({
      where,

      skip,
      take: limit,

      orderBy: {
        createdAt: "desc",
      },

      include: studentInclude,
    }),

    prisma.student.count({
      where,
    }),

    prisma.student.groupBy({
      by: ["status"],

      where: {
        instituteId: institute.id,
      },

      _count: {
        _all: true,
      },
    }),
  ]);

  const summary = {
    total: 0,
    active: 0,
    inactive: 0,
    completed: 0,
    dropped: 0,
  };

  for (const item of statusCounts) {
    const count = item._count._all;

    summary.total += count;

    summary[item.status.toLowerCase()] = count;
  }

  return {
    students,

    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },

    summary,

    available: true,
  };
};

// --------------------------------------------------
// Get Student By ID
// --------------------------------------------------

export const getInstituteStudentByIdService = async (
  instituteId,
  studentId
) => {
  const institute = await verifyInstitute(instituteId);

  return verifyStudent(
    institute.id,
    studentId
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
  const institute = await verifyInstitute(instituteId);

  const student = await verifyStudent(
    institute.id,
    studentId
  );

  const updateData = {};

  // Allowed Text Fields
  const textFields = [
    "name",
    "email",
    "phone",
    "alternatePhone",
    "fatherName",
    "motherName",
    "guardianName",
    "guardianPhone",
    "address",
    "city",
    "state",
    "pincode",
    "notes",
    "admissionNumber",
  ];

  for (const field of textFields) {
    if (data[field] !== undefined) {
      updateData[field] = cleanString(data[field]);
    }
  }

  // Required Field Validation
  if (
    updateData.name !== undefined &&
    !updateData.name
  ) {
    throw ApiError.badRequest(
      "Student name is required"
    );
  }

  if (
    updateData.phone !== undefined &&
    !updateData.phone
  ) {
    throw ApiError.badRequest(
      "Phone number is required"
    );
  }

  if (
    updateData.admissionNumber !== undefined &&
    !updateData.admissionNumber
  ) {
    throw ApiError.badRequest(
      "Admission number is required"
    );
  }

  // Email Validation
  if (updateData.email) {
    updateData.email =
      updateData.email.toLowerCase();

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        updateData.email
      )
    ) {
      throw ApiError.badRequest(
        "Invalid email address"
      );
    }
  }

  // Gender
  if (data.gender !== undefined) {
    updateData.gender = validateGender(
      data.gender
    );
  }

  // Date of Birth
  if (data.dateOfBirth !== undefined) {
    updateData.dateOfBirth = parseDate(
      data.dateOfBirth,
      "date of birth"
    );
  }

  // Admission Date
  if (data.admissionDate !== undefined) {
    const admissionDate = parseDate(
      data.admissionDate,
      "admission date"
    );

    if (!admissionDate) {
      throw ApiError.badRequest(
        "Admission date is required"
      );
    }

    updateData.admissionDate = admissionDate;
  }

  // Student Status
  if (data.status !== undefined) {
    updateData.status = validateStatus(
      data.status
    );
  }

  // Course and Batch Assignment
  if (
    data.courseId !== undefined ||
    data.batchId !== undefined
  ) {
    const courseId =
      data.courseId !== undefined
        ? optionalId(data.courseId, "course ID")
        : student.courseId;

    let batchId =
      data.batchId !== undefined
        ? optionalId(data.batchId, "batch ID")
        : student.batchId;

    // Clear previous batch when course changes
    if (
      data.courseId !== undefined &&
      courseId !== student.courseId &&
      data.batchId === undefined
    ) {
      batchId = null;
    }

    const assignment = await verifyCourseAndBatch(
      institute.id,
      courseId,
      batchId
    );

    updateData.courseId = assignment.courseId;
    updateData.batchId = assignment.batchId;
  }

  try {
    return await prisma.student.update({
      where: {
        id: student.id,
        instituteId: institute.id,
      },

      data: updateData,

      include: studentInclude,
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw ApiError.badRequest(
        "Admission number already exists"
      );
    }

    if (error.code === "P2025") {
      throw ApiError.notFound(
        "Student not found"
      );
    }

    throw error;
  }
};

// --------------------------------------------------
// Update Student Status
// --------------------------------------------------

export const updateInstituteStudentStatusService =
  async (
    instituteId,
    studentId,
    status
  ) => {
    const institute = await verifyInstitute(
      instituteId
    );

    const student = await verifyStudent(
      institute.id,
      studentId
    );

    const normalizedStatus = validateStatus(status);

    return prisma.student.update({
      where: {
        id: student.id,
        instituteId: institute.id,
      },

      data: {
        status: normalizedStatus,
      },

      include: studentInclude,
    });
  };

// --------------------------------------------------
// Delete Student
// --------------------------------------------------

export const deleteInstituteStudentService = async (
  instituteId,
  studentId
) => {
  const institute = await verifyInstitute(instituteId);

  const student = await verifyStudent(
    institute.id,
    studentId
  );

  await prisma.student.delete({
    where: {
      id: student.id,
      instituteId: institute.id,
    },
  });

  return {
    id: student.id,
    message: "Student deleted successfully",
  };
};