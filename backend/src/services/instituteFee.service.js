import prisma from "../config/prisma.js";
import { ApiError } from "../lib/ApiError.js";

const VALID_FEE_STATUSES = ["PENDING", "PARTIAL", "PAID", "OVERDUE"];

const validateFeeData = (data) => {
  const errors = [];

  const studentId = Number(data.studentId);
  const totalAmount = Number(data.totalAmount);

  if (!Number.isInteger(studentId) || studentId <= 0) {
    errors.push("Valid studentId is required");
  }

  if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
    errors.push("Total amount must be greater than zero");
  }

  if (
    data.discount !== undefined &&
    (!Number.isFinite(Number(data.discount)) || Number(data.discount) < 0)
  ) {
    errors.push("Discount must be a valid non-negative amount");
  }

  if (data.dueDate && Number.isNaN(new Date(data.dueDate).getTime())) {
    errors.push("Invalid due date");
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
      entityType: "STUDENT_FEE",
      entityId: String(entityId),
      description,
    },
  });
};

const getInstituteStudent = async (instituteId, studentId) => {
  const student = await prisma.student.findFirst({
    where: {
      id: Number(studentId),
      instituteId,
      status: "ACTIVE",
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

  if (!student) {
    throw ApiError.notFound("Active student not found");
  }

  return student;
};

// CREATE STUDENT FEE
export const createInstituteFeeService = async (instituteId, data, userId) => {
  validateFeeData(data);

  const studentId = Number(data.studentId);

  const student = await getInstituteStudent(instituteId, studentId);

  const totalAmount = Number(data.totalAmount);
  const discount = Number(data.discount || 0);

  if (discount > totalAmount) {
    throw ApiError.badRequest("Discount cannot exceed total amount");
  }

  const finalAmount = totalAmount - discount;

  const existingFee = await prisma.studentFee.findFirst({
    where: {
      instituteId,
      studentId,
      feeTitle: data.feeTitle?.trim() || "Course Fee",
      status: {
        in: ["PENDING", "PARTIAL", "OVERDUE"],
      },
    },
  });

  if (existingFee && !data.allowDuplicate) {
    throw ApiError.conflict(
      "An unpaid fee with this title already exists for this student",
    );
  }

  return prisma.$transaction(async (tx) => {
    const fee = await tx.studentFee.create({
      data: {
        instituteId,
        studentId,
        feeTitle: data.feeTitle?.trim() || "Course Fee",
        totalAmount,
        discount,
        finalAmount,
        paidAmount: 0,
        pendingAmount: finalAmount,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        status: finalAmount === 0 ? "PAID" : "PENDING",
        description: data.description?.trim() || null,
      },
      include: {
        student: {
          select: {
            id: true,
            admissionNumber: true,
            name: true,
            phone: true,
          },
        },
      },
    });

    await createAuditLog(
      tx,
      instituteId,
      "FEE_CREATED",
      fee.id,
      `Fee created for student ${student.name}`,
    );

    return fee;
  });
};

// GET ALL STUDENT FEES
export const getInstituteFeesService = async (instituteId, query = {}) => {
  const {
    search = "",
    status = "ALL",
    studentId,
    dateFrom,
    dateTo,
    page = 1,
    limit = 10,
  } = query;

  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));

  const where = {
    instituteId,

    ...(status !== "ALL" && VALID_FEE_STATUSES.includes(status)
      ? { status }
      : {}),

    ...(studentId && {
      studentId: Number(studentId),
    }),

    ...(search && {
      OR: [
        {
          feeTitle: {
            contains: search,
          },
        },
        {
          student: {
            name: {
              contains: search,
            },
          },
        },
        {
          student: {
            admissionNumber: {
              contains: search,
            },
          },
        },
      ],
    }),

    ...((dateFrom || dateTo) && {
      createdAt: {
        ...(dateFrom && {
          gte: new Date(dateFrom),
        }),
        ...(dateTo && {
          lte: new Date(dateTo),
        }),
      },
    }),
  };

  const [fees, total] = await Promise.all([
    prisma.studentFee.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            admissionNumber: true,
            name: true,
            phone: true,
          },
        },
        payments: {
          orderBy: {
            createdAt: "desc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    }),

    prisma.studentFee.count({ where }),
  ]);

  return {
    fees,
    pagination: {
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  };
};

// GET FEE DETAILS
export const getInstituteFeeByIdService = async (instituteId, feeId) => {
  const fee = await prisma.studentFee.findFirst({
    where: {
      id: Number(feeId),
      instituteId,
    },
    include: {
      student: true,
      payments: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  if (!fee) {
    throw ApiError.notFound("Fee record not found");
  }

  return fee;
};

// UPDATE FEE
export const updateInstituteFeeService = async (instituteId, feeId, data) => {
  const id = Number(feeId);

  const existingFee = await prisma.studentFee.findFirst({
    where: {
      id,
      instituteId,
    },
  });

  if (!existingFee) {
    throw ApiError.notFound("Fee record not found");
  }

  if (Number(existingFee.paidAmount) > 0) {
    throw ApiError.badRequest(
      "Fee details cannot be changed after a payment. Manage the remaining balance separately.",
    );
  }

  const updateData = {};

  if (data.feeTitle !== undefined) {
    if (typeof data.feeTitle !== "string" || data.feeTitle.trim().length < 2) {
      throw ApiError.badRequest("Valid fee title is required");
    }

    updateData.feeTitle = data.feeTitle.trim();
  }

  if (data.totalAmount !== undefined) {
    const amount = Number(data.totalAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw ApiError.badRequest("Invalid total amount");
    }

    updateData.totalAmount = amount;
  }

  if (data.discount !== undefined) {
    const discount = Number(data.discount);

    if (!Number.isFinite(discount) || discount < 0) {
      throw ApiError.badRequest("Invalid discount");
    }

    updateData.discount = discount;
  }

  if (data.description !== undefined) {
    updateData.description = data.description?.trim() || null;
  }

  if (data.dueDate !== undefined) {
    updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;
  }

  const totalAmount = updateData.totalAmount ?? Number(existingFee.totalAmount);

  const discount = updateData.discount ?? Number(existingFee.discount);

  if (discount > totalAmount) {
    throw ApiError.badRequest("Discount cannot exceed total amount");
  }

  updateData.finalAmount = totalAmount - discount;
  updateData.pendingAmount = updateData.finalAmount;
  updateData.status = updateData.finalAmount === 0 ? "PAID" : "PENDING";

  return prisma.$transaction(async (tx) => {
    const fee = await tx.studentFee.update({
      where: { id },
      data: updateData,
    });

    await createAuditLog(
      tx,
      instituteId,
      "FEE_UPDATED",
      id,
      `Fee ${fee.feeTitle} updated`,
    );

    return fee;
  });
};

// GET STUDENT FEE HISTORY
export const getInstituteStudentFeeHistoryService = async (
  instituteId,
  studentId,
) => {
  await getInstituteStudent(instituteId, studentId);

  const fees = await prisma.studentFee.findMany({
    where: {
      instituteId,
      studentId: Number(studentId),
    },
    include: {
      payments: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const summary = fees.reduce(
    (result, fee) => {
      result.totalFees += Number(fee.totalAmount);
      result.totalDiscount += Number(fee.discount);
      result.totalPaid += Number(fee.paidAmount);
      result.totalPending += Number(fee.pendingAmount);

      return result;
    },
    {
      totalFees: 0,
      totalDiscount: 0,
      totalPaid: 0,
      totalPending: 0,
    },
  );

  return {
    fees,
    summary,
  };
};

// FEE SUMMARY
export const getInstituteFeeSummaryService = async (instituteId) => {
  const fees = await prisma.studentFee.findMany({
    where: {
      instituteId,
    },
    select: {
      totalAmount: true,
      discount: true,
      finalAmount: true,
      paidAmount: true,
      pendingAmount: true,
      status: true,
    },
  });

  const summary = fees.reduce(
    (result, fee) => {
      result.totalFees += Number(fee.finalAmount);
      result.totalCollected += Number(fee.paidAmount);
      result.totalPending += Number(fee.pendingAmount);
      result.totalDiscount += Number(fee.discount);

      result.totalRecords += 1;

      if (fee.status === "PAID") result.paidRecords += 1;
      if (fee.status === "PENDING") result.pendingRecords += 1;
      if (fee.status === "PARTIAL") result.partialRecords += 1;
      if (fee.status === "OVERDUE") result.overdueRecords += 1;

      return result;
    },
    {
      totalFees: 0,
      totalCollected: 0,
      totalPending: 0,
      totalDiscount: 0,
      totalRecords: 0,
      paidRecords: 0,
      pendingRecords: 0,
      partialRecords: 0,
      overdueRecords: 0,
    },
  );

  return summary;
};
