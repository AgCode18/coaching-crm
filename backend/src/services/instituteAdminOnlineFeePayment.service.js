import prisma from "../config/prisma.js";

import {
  createInstituteOnlineFeePaymentOrderService,
  verifyInstituteOnlineFeePaymentService,
  markInstituteOnlineFeePaymentFailedService,
} from "./instituteOnlineFeePayment.service.js";

// Create Razorpay order for an institute admin
export const createAdminOnlineFeePaymentOrderService = async (
  instituteId,
  studentFeeId,
  amount,
) => {
  const institute = Number(instituteId);
  const feeId = Number(studentFeeId);
  const paymentAmount = Number(amount);

  if (!institute || !feeId || !Number.isFinite(paymentAmount)) {
    throw new Error("Valid institute, student fee and amount are required.");
  }

  if (paymentAmount <= 0) {
    throw new Error("Payment amount must be greater than zero.");
  }

  const studentFee = await prisma.studentFee.findFirst({
    where: {
      id: feeId,
      instituteId: institute,
    },
    select: {
      id: true,
      studentId: true,
      pendingAmount: true,
      status: true,
    },
  });

  if (!studentFee) {
    throw new Error("Student fee record not found.");
  }

  if (studentFee.status === "PAID" || Number(studentFee.pendingAmount) <= 0) {
    throw new Error("This student fee has already been paid.");
  }

  if (paymentAmount > Number(studentFee.pendingAmount)) {
    throw new Error("Payment amount exceeds the pending fee amount.");
  }

  return createInstituteOnlineFeePaymentOrderService(
    institute,
    studentFee.studentId,
    studentFee.id,
    paymentAmount,
  );
};

// Verify Razorpay payment for an institute admin
export const verifyAdminOnlineFeePaymentService = async (
  instituteId,
  paymentData,
) => {
  const institute = Number(instituteId);
  const paymentRecordId = Number(paymentData?.paymentRecordId);

  if (!institute || !paymentRecordId) {
    throw new Error("Institute ID and payment record ID are required.");
  }

  const payment = await prisma.feePayment.findFirst({
    where: {
      id: paymentRecordId,
      instituteId: institute,
    },
    select: {
      id: true,
      studentId: true,
      status: true,
    },
  });

  if (!payment) {
    throw new Error("Payment record not found.");
  }

  return verifyInstituteOnlineFeePaymentService(
    institute,
    payment.studentId,
    paymentData,
  );
};

// Mark Razorpay payment as failed
export const markAdminOnlineFeePaymentFailedService = async (
  instituteId,
  paymentRecordId,
) => {
  const institute = Number(instituteId);
  const paymentId = Number(paymentRecordId);

  if (!institute || !paymentId) {
    throw new Error("Institute ID and payment record ID are required.");
  }

  const payment = await prisma.feePayment.findFirst({
    where: {
      id: paymentId,
      instituteId: institute,
    },
    select: {
      id: true,
      studentId: true,
      status: true,
    },
  });

  if (!payment) {
    throw new Error("Payment record not found.");
  }

  return markInstituteOnlineFeePaymentFailedService(
    institute,
    payment.studentId,
    payment.id,
  );
};
