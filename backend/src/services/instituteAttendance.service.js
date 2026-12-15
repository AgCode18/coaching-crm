import prisma from "../config/prisma.js";
import { ApiError } from "../lib/ApiError.js";

const VALID_STATUSES = ["PRESENT", "ABSENT", "LATE", "LEAVE"];

const validateDate = (date) => {
  const parsedDate = new Date(date);

  if (!date || Number.isNaN(parsedDate.getTime())) {
    throw ApiError.badRequest("A valid attendance date is required");
  }

  return parsedDate;
};

const createAuditLog = async (tx, instituteId, action, description) => {
  await tx.auditLog.create({
    data: {
      actorType: "INSTITUTE_USER",
      instituteId,
      action,
      entityType: "ATTENDANCE",
      description,
    },
  });
};

// GET BATCH AND ITS STUDENTS
const getBatchStudents = async (instituteId, batchId) => {
  const batch = await prisma.batch.findFirst({
    where: {
      id: Number(batchId),
      instituteId,
      isActive: true,
    },
    include: {
      students: {
        where: {
          instituteId,
          status: "ACTIVE",
        },
        select: {
          id: true,
          admissionNumber: true,
          name: true,
          phone: true,
        },
        orderBy: {
          name: "asc",
        },
      },
    },
  });

  if (!batch) {
    throw ApiError.notFound("Batch not found");
  }

  return batch;
};

// MARK ATTENDANCE
export const markInstituteAttendanceService = async (
  instituteId,
  data,
  userId,
) => {
  const batchId = Number(data.batchId);
  const attendanceDate = validateDate(data.date);
  const attendanceRecords = data.records;

  if (!Number.isInteger(batchId) || batchId <= 0) {
    throw ApiError.badRequest("Valid batchId is required");
  }

  if (!Array.isArray(attendanceRecords) || attendanceRecords.length === 0) {
    throw ApiError.badRequest("Attendance records are required");
  }

  const batch = await getBatchStudents(instituteId, batchId);

  const studentIds = new Set(batch.students.map((student) => student.id));

  const seenStudentIds = new Set();

  for (const record of attendanceRecords) {
    const studentId = Number(record.studentId);

    if (!Number.isInteger(studentId) || !studentIds.has(studentId)) {
      throw ApiError.badRequest(`Invalid student ID: ${record.studentId}`);
    }

    if (seenStudentIds.has(studentId)) {
      throw ApiError.badRequest(`Duplicate student ID: ${studentId}`);
    }

    seenStudentIds.add(studentId);

    if (!VALID_STATUSES.includes(record.status)) {
      throw ApiError.badRequest(
        `Invalid attendance status for student ${studentId}`,
      );
    }
  }

  return prisma.$transaction(async (tx) => {
    const results = [];

    for (const record of attendanceRecords) {
      const studentId = Number(record.studentId);

      const existingAttendance = await tx.attendance.findFirst({
        where: {
          instituteId,
          studentId,
          batchId,
          date: attendanceDate,
        },
      });

      if (existingAttendance) {
        const updated = await tx.attendance.update({
          where: {
            id: existingAttendance.id,
          },
          data: {
            status: record.status,
            remarks: record.remarks?.trim() || null,
            markedById: Number(userId),
          },
        });

        results.push(updated);
      } else {
        const created = await tx.attendance.create({
          data: {
            instituteId,
            studentId,
            batchId,
            date: attendanceDate,
            status: record.status,
            remarks: record.remarks?.trim() || null,
            markedById: Number(userId),
          },
        });

        results.push(created);
      }
    }

    await createAuditLog(
      tx,
      instituteId,
      "ATTENDANCE_MARKED",
      `Attendance marked for batch ${batch.name} on ${attendanceDate.toISOString().slice(0, 10)}`,
    );

    return results;
  });
};

// GET BATCH ATTENDANCE FOR A DATE
export const getInstituteBatchAttendanceService = async (
  instituteId,
  batchId,
  date,
) => {
  const attendanceDate = validateDate(date);

  const batch = await getBatchStudents(instituteId, batchId);

  const attendance = await prisma.attendance.findMany({
    where: {
      instituteId,
      batchId: Number(batchId),
      date: attendanceDate,
    },
    include: {
      student: {
        select: {
          id: true,
          admissionNumber: true,
          name: true,
        },
      },
    },
    orderBy: {
      student: {
        name: "asc",
      },
    },
  });

  const attendanceMap = new Map(
    attendance.map((item) => [item.studentId, item]),
  );

  const records = batch.students.map((student) => ({
    student,
    attendance: attendanceMap.get(student.id) || null,
    status: attendanceMap.get(student.id)?.status || "NOT_MARKED",
  }));

  return {
    batch: {
      id: batch.id,
      name: batch.name,
      courseId: batch.courseId,
    },
    date: attendanceDate,
    totalStudents: batch.students.length,
    markedStudents: attendance.length,
    records,
  };
};

// GET ATTENDANCE HISTORY
export const getInstituteAttendanceHistoryService = async (
  instituteId,
  query = {},
) => {
  const {
    batchId,
    studentId,
    status,
    dateFrom,
    dateTo,
    page = 1,
    limit = 20,
  } = query;

  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

  const where = {
    instituteId,

    ...(batchId && {
      batchId: Number(batchId),
    }),

    ...(studentId && {
      studentId: Number(studentId),
    }),

    ...(status &&
      status !== "ALL" && {
        status,
      }),

    ...((dateFrom || dateTo) && {
      date: {
        ...(dateFrom && {
          gte: validateDate(dateFrom),
        }),
        ...(dateTo && {
          lte: validateDate(dateTo),
        }),
      },
    }),
  };

  const [attendance, total] = await Promise.all([
    prisma.attendance.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            admissionNumber: true,
            name: true,
          },
        },
        batch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        date: "desc",
      },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    }),

    prisma.attendance.count({ where }),
  ]);

  return {
    attendance,
    pagination: {
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  };
};

// UPDATE SINGLE ATTENDANCE
export const updateInstituteAttendanceService = async (
  instituteId,
  attendanceId,
  data,
  userId,
) => {
  const id = Number(attendanceId);

  if (data.status && !VALID_STATUSES.includes(data.status)) {
    throw ApiError.badRequest("Invalid attendance status");
  }

  const existingAttendance = await prisma.attendance.findFirst({
    where: {
      id,
      instituteId,
    },
  });

  if (!existingAttendance) {
    throw ApiError.notFound("Attendance record not found");
  }

  if (
    data.remarks !== undefined &&
    data.remarks !== null &&
    typeof data.remarks !== "string"
  ) {
    throw ApiError.badRequest("Remarks must be a string");
  }

  return prisma.$transaction(async (tx) => {
    const attendance = await tx.attendance.update({
      where: {
        id,
      },
      data: {
        ...(data.status !== undefined && {
          status: data.status,
        }),
        ...(data.remarks !== undefined && {
          remarks: data.remarks?.trim() || null,
        }),
        markedById: Number(userId),
      },
    });

    await createAuditLog(
      tx,
      instituteId,
      "ATTENDANCE_UPDATED",
      `Attendance record ${id} updated`,
    );

    return attendance;
  });
};

// ATTENDANCE SUMMARY
export const getInstituteAttendanceSummaryService = async (
  instituteId,
  query = {},
) => {
  const where = {
    instituteId,
    ...(query.batchId && {
      batchId: Number(query.batchId),
    }),
    ...(query.date && {
      date: validateDate(query.date),
    }),
  };

  const grouped = await prisma.attendance.groupBy({
    by: ["status"],
    where,
    _count: {
      _all: true,
    },
  });

  const summary = {
    PRESENT: 0,
    ABSENT: 0,
    LATE: 0,
    LEAVE: 0,
    total: 0,
  };

  for (const item of grouped) {
    summary[item.status] = item._count._all;
    summary.total += item._count._all;
  }

  return summary;
};
