import crypto from "node:crypto";

import prisma from "../config/prisma.js";
import { ApiError } from "../lib/ApiError.js";

const PAYMENT_METHODS = [
  "CASH",
  "UPI",
  "BANK_TRANSFER",
  "CARD",
  "CHEQUE",
  "RAZORPAY",
];

const generateReceiptNumber = () => {
  const date = new Date();
  const datePart = date.toISOString().slice(0, 10).replaceAll("-", "");
  const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();

  return `FEE-${datePart}-${randomPart}`;
};

const validatePayment = ({ amount, paymentMethod }) => {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw ApiError.badRequest("Payment amount must be greater than zero");
  }

  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw ApiError.badRequest("Invalid payment method");
  }

  return numericAmount;
};

const getPaymentStatus = (paidAmount, finalAmount) => {
  if (paidAmount >= finalAmount) return "PAID";
  if (paidAmount > 0) return "PARTIAL";
  return "PENDING";
};

// --------------------------------------------------
// CREATE FEE PAYMENT
// --------------------------------------------------

export const createInstituteFeePaymentService = async (
  instituteId,
  data,
  collectedById,
) => {
  const amount = validatePayment(data);

  const result = await prisma.$transaction(
    async (tx) => {
      const fee = await tx.studentFee.findFirst({
        where: {
          id: Number(data.studentFeeId),
          instituteId,
        },
        include: {
          student: {
            select: {
              id: true,
              name: true,
              admissionNumber: true,
            },
          },
        },
      });

      if (!fee) {
        throw ApiError.notFound("Student fee record not found");
      }

      const currentPaidAmount = Number(fee.paidAmount);
      const finalAmount = Number(fee.finalAmount);
      const pendingAmount = Number(fee.pendingAmount);

      if (pendingAmount <= 0 || fee.status === "PAID") {
        throw ApiError.badRequest("This fee has already been paid");
      }

      if (amount > pendingAmount) {
        throw ApiError.badRequest(`Maximum payable amount is ${pendingAmount}`);
      }

      const newPaidAmount = Number((currentPaidAmount + amount).toFixed(2));

      const newPendingAmount = Number((finalAmount - newPaidAmount).toFixed(2));

      const newStatus = getPaymentStatus(newPaidAmount, finalAmount);

      const payment = await tx.feePayment.create({
        data: {
          instituteId,
          studentId: fee.studentId,
          studentFeeId: fee.id,
          amount,
          paymentMethod: data.paymentMethod,
          transactionId: data.transactionId?.trim() || null,
          receiptNumber: generateReceiptNumber(),
          notes: data.notes?.trim() || null,
          status: "SUCCESS",
          paidAt: new Date(),
          collectedById: collectedById || null,
        },
      });

      const updatedFee = await tx.studentFee.update({
        where: {
          id: fee.id,
        },
        data: {
          paidAmount: newPaidAmount,
          pendingAmount: newPendingAmount,
          status: newStatus,
        },
      });

      await tx.auditLog.create({
        data: {
          actorType: "INSTITUTE_USER",
          instituteId,
          action: "FEE_PAYMENT_COLLECTED",
          entityType: "FeePayment",
          entityId: String(payment.id),
          description: `Payment of ₹${amount} collected for student ${fee.student.name}. Receipt: ${payment.receiptNumber}`,
        },
      });

      return {
        payment,
        fee: updatedFee,
        student: fee.student,
      };
    },
    {
      isolationLevel: "Serializable",
    },
  );

  return result;
};

// --------------------------------------------------
// GET ALL PAYMENTS
// --------------------------------------------------

export const getInstituteFeePaymentsService = async (
  instituteId,
  query = {},
) => {
  const {
    search = "",
    paymentMethod,
    dateFrom,
    dateTo,
    page = 1,
    limit = 10,
  } = query;

  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));

  const where = {
    instituteId,
    status: "SUCCESS",
  };

  if (paymentMethod && PAYMENT_METHODS.includes(paymentMethod)) {
    where.paymentMethod = paymentMethod;
  }

  if (dateFrom || dateTo) {
    where.paidAt = {};

    if (dateFrom) {
      where.paidAt.gte = new Date(dateFrom);
    }

    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      where.paidAt.lte = endDate;
    }
  }

  if (search.trim()) {
    where.OR = [
      {
        receiptNumber: {
          contains: search.trim(),
        },
      },
      {
        transactionId: {
          contains: search.trim(),
        },
      },
      {
        student: {
          name: {
            contains: search.trim(),
          },
        },
      },
      {
        student: {
          admissionNumber: {
            contains: search.trim(),
          },
        },
      },
    ];
  }

  const [payments, total] = await Promise.all([
    prisma.feePayment.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            admissionNumber: true,
            phone: true,
          },
        },
        studentFee: {
          select: {
            id: true,
            feeTitle: true,
            totalAmount: true,
            finalAmount: true,
          },
        },
      },
      orderBy: {
        paidAt: "desc",
      },
      skip: (pageNumber - 1) * pageSize,
      take: pageSize,
    }),

    prisma.feePayment.count({ where }),
  ]);

  return {
    payments,
    pagination: {
      total,
      page: pageNumber,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  };
};

// --------------------------------------------------
// GET PAYMENT DETAILS
// --------------------------------------------------

export const getInstituteFeePaymentByIdService = async (
  instituteId,
  paymentId,
) => {
  const payment = await prisma.feePayment.findFirst({
    where: {
      id: Number(paymentId),
      instituteId,
    },
    include: {
      student: true,
      studentFee: true,
    },
  });

  if (!payment) {
    throw ApiError.notFound("Payment record not found");
  }

  return payment;
};

// --------------------------------------------------
// GET STUDENT PAYMENT HISTORY
// --------------------------------------------------

export const getInstituteStudentPaymentHistoryService = async (
  instituteId,
  studentId,
) => {
  const student = await prisma.student.findFirst({
    where: {
      id: Number(studentId),
      instituteId,
    },
    select: {
      id: true,
      name: true,
      admissionNumber: true,
      phone: true,
    },
  });

  if (!student) {
    throw ApiError.notFound("Student not found");
  }

  const payments = await prisma.feePayment.findMany({
    where: {
      instituteId,
      studentId: student.id,
      status: "SUCCESS",
    },
    include: {
      studentFee: {
        select: {
          id: true,
          feeTitle: true,
          totalAmount: true,
          finalAmount: true,
        },
      },
    },
    orderBy: {
      paidAt: "desc",
    },
  });

  const totalPaid = payments.reduce(
    (sum, payment) => sum + Number(payment.amount),
    0,
  );

  return {
    student,
    payments,
    summary: {
      totalPayments: payments.length,
      totalPaid,
    },
  };
};

// --------------------------------------------------
// GET PAYMENT SUMMARY
// --------------------------------------------------

export const getInstituteFeePaymentSummaryService = async (
  instituteId,
  query = {},
) => {
  const where = {
    instituteId,
    status: "SUCCESS",
  };

  if (query.dateFrom || query.dateTo) {
    where.paidAt = {};

    if (query.dateFrom) {
      where.paidAt.gte = new Date(query.dateFrom);
    }

    if (query.dateTo) {
      const endDate = new Date(query.dateTo);
      endDate.setHours(23, 59, 59, 999);
      where.paidAt.lte = endDate;
    }
  }

  const [aggregate, paymentCount, paymentMethods] = await Promise.all([
    prisma.feePayment.aggregate({
      where,
      _sum: {
        amount: true,
      },
    }),

    prisma.feePayment.count({ where }),

    prisma.feePayment.groupBy({
      by: ["paymentMethod"],
      where,
      _sum: {
        amount: true,
      },
      _count: {
        id: true,
      },
    }),
  ]);

  return {
    totalCollected: Number(aggregate._sum.amount || 0),
    totalPayments: paymentCount,
    paymentMethods,
  };
};

// --------------------------------------------------
// GET PAYMENT RECEIPT
// --------------------------------------------------

export const getInstituteFeePaymentReceiptService = async (
  instituteId,
  paymentId,
) => {
  const payment = await prisma.feePayment.findFirst({
    where: {
      id: Number(paymentId),
      instituteId,
      status: "SUCCESS",
    },
    include: {
      institute: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          city: true,
          state: true,
        },
      },
      student: {
        select: {
          id: true,
          name: true,
          admissionNumber: true,
          phone: true,
        },
      },
      studentFee: {
        select: {
          id: true,
          feeTitle: true,
          totalAmount: true,
          discount: true,
          finalAmount: true,
        },
      },
    },
  });

  if (!payment) {
    throw ApiError.notFound("Payment receipt not found");
  }

  return payment;
};
