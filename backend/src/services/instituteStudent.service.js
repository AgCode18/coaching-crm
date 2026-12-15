import prisma from "../config/prisma.js";
import { ApiError } from "../lib/ApiError.js";

const allowedStatuses = ["ACTIVE", "INACTIVE", "COMPLETED", "DROPPED"];

const validateStudentData = (data) => {
  if (!data.name || data.name.trim().length < 2) {
    throw ApiError.badRequest(
      "Student name must contain at least 2 characters",
    );
  }

  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    throw ApiError.badRequest("Please provide a valid email");
  }

  if (data.phone && !/^[0-9+\-\s()]{7,20}$/.test(data.phone)) {
    throw ApiError.badRequest("Please provide a valid phone number");
  }

  if (data.guardianPhone && !/^[0-9+\-\s()]{7,20}$/.test(data.guardianPhone)) {
    throw ApiError.badRequest("Please provide a valid guardian phone number");
  }
};

const studentSelect = {
  id: true,
  instituteId: true,
  admissionNumber: true,
  name: true,
  email: true,
  phone: true,
  gender: true,
  dateOfBirth: true,
  guardianName: true,
  guardianPhone: true,
  address: true,
  status: true,
  createdAt: true,
  updatedAt: true,
};

// Create Student Admission
export const createInstituteStudentService = async (instituteId, data) => {
  if (!instituteId) {
    throw ApiError.badRequest("Institute ID is required");
  }

  validateStudentData(data);

  const admissionNumber = data.admissionNumber?.trim();

  if (!admissionNumber) {
    throw ApiError.badRequest("Admission number is required");
  }

  const existingStudent = await prisma.student.findFirst({
    where: {
      instituteId,
      admissionNumber,
    },
  });

  if (existingStudent) {
    throw ApiError.conflict(
      "Admission number already exists in this institute",
    );
  }

  const student = await prisma.$transaction(async (tx) => {
    const createdStudent = await tx.student.create({
      data: {
        instituteId,
        admissionNumber,
        name: data.name.trim(),
        email: data.email?.trim().toLowerCase() || null,
        phone: data.phone?.trim() || null,
        gender: data.gender || null,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
        guardianName: data.guardianName?.trim() || null,
        guardianPhone: data.guardianPhone?.trim() || null,
        address: data.address?.trim() || null,
        status: "ACTIVE",
      },
      select: studentSelect,
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId,
        action: "CREATE",
        entityType: "STUDENT",
        entityId: String(createdStudent.id),
        description: `New student admitted: ${createdStudent.name}`,
      },
    });

    return createdStudent;
  });

  return student;
};

// Get All Students
export const getInstituteStudentsService = async (instituteId, query = {}) => {
  if (!instituteId) {
    throw ApiError.badRequest("Institute ID is required");
  }

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

  const skip = (page - 1) * limit;

  const where = {
    instituteId,
  };

  if (query.status) {
    if (!allowedStatuses.includes(query.status)) {
      throw ApiError.badRequest("Invalid student status");
    }

    where.status = query.status;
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
        admissionNumber: {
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
    ];
  }

  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      select: studentSelect,
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.student.count({ where }),
  ]);

  return {
    students,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get Student By ID
export const getInstituteStudentByIdService = async (
  instituteId,
  studentId,
) => {
  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      instituteId,
    },
    select: studentSelect,
  });

  if (!student) {
    throw ApiError.notFound("Student not found");
  }

  return student;
};

// Update Student
export const updateInstituteStudentService = async (
  instituteId,
  studentId,
  data,
) => {
  const existingStudent = await prisma.student.findFirst({
    where: {
      id: studentId,
      instituteId,
    },
  });

  if (!existingStudent) {
    throw ApiError.notFound("Student not found");
  }

  const updateData = {};

  if (data.name !== undefined) {
    updateData.name = data.name.trim();
  }

  if (data.email !== undefined) {
    updateData.email = data.email ? data.email.trim().toLowerCase() : null;
  }

  if (data.phone !== undefined) {
    updateData.phone = data.phone?.trim() || null;
  }

  if (data.gender !== undefined) {
    updateData.gender = data.gender || null;
  }

  if (data.dateOfBirth !== undefined) {
    updateData.dateOfBirth = data.dateOfBirth
      ? new Date(data.dateOfBirth)
      : null;
  }

  if (data.guardianName !== undefined) {
    updateData.guardianName = data.guardianName?.trim() || null;
  }

  if (data.guardianPhone !== undefined) {
    updateData.guardianPhone = data.guardianPhone?.trim() || null;
  }

  if (data.address !== undefined) {
    updateData.address = data.address?.trim() || null;
  }

  if (data.admissionNumber !== undefined) {
    const admissionNumber = data.admissionNumber.trim();

    if (!admissionNumber) {
      throw ApiError.badRequest("Admission number is required");
    }

    const duplicate = await prisma.student.findFirst({
      where: {
        instituteId,
        admissionNumber,
        NOT: {
          id: studentId,
        },
      },
    });

    if (duplicate) {
      throw ApiError.conflict("Admission number already exists");
    }

    updateData.admissionNumber = admissionNumber;
  }

  if (data.status !== undefined) {
    if (!allowedStatuses.includes(data.status)) {
      throw ApiError.badRequest("Invalid student status");
    }

    updateData.status = data.status;
  }

  if (Object.keys(updateData).length === 0) {
    throw ApiError.badRequest("No valid fields provided for update");
  }

  validateStudentData({
    name: updateData.name ?? existingStudent.name,
    email: updateData.email,
    phone: updateData.phone,
    guardianPhone: updateData.guardianPhone,
  });

  return prisma.$transaction(async (tx) => {
    const updatedStudent = await tx.student.update({
      where: {
        id: studentId,
      },
      data: updateData,
      select: studentSelect,
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId,
        action: "UPDATE",
        entityType: "STUDENT",
        entityId: String(studentId),
        description: `Student record updated: ${updatedStudent.name}`,
      },
    });

    return updatedStudent;
  });
};

// Update Student Status
export const updateInstituteStudentStatusService = async (
  instituteId,
  studentId,
  status,
) => {
  if (!allowedStatuses.includes(status)) {
    throw ApiError.badRequest("Invalid student status");
  }

  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      instituteId,
    },
  });

  if (!student) {
    throw ApiError.notFound("Student not found");
  }

  if (student.status === status) {
    throw ApiError.badRequest(`Student is already ${status.toLowerCase()}`);
  }

  return prisma.$transaction(async (tx) => {
    const updatedStudent = await tx.student.update({
      where: {
        id: studentId,
      },
      data: {
        status,
      },
      select: studentSelect,
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId,
        action: "UPDATE",
        entityType: "STUDENT",
        entityId: String(studentId),
        description: `Student status changed to ${status}: ${student.name}`,
      },
    });

    return updatedStudent;
  });
};
