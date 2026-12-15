import crypto from "crypto";
import Razorpay from "razorpay";

import prisma from "../config/prisma.js";
import { getInstituteRazorpayCredentialsService } from "./institutePaymentGateway.service.js";

// HELPERS
const toPaise = (amount) => {
  return Math.round(Number(amount) * 100);
};

const generateReceiptNumber = () => {
  return `FEE-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

const validatePositiveId = (value, fieldName) => {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(`Valid ${fieldName} is required.`);
  }

  return id;
};

const verifyRazorpaySignature = ({
  orderId,
  paymentId,
  signature,
  keySecret,
}) => {
  const generatedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const generatedBuffer = Buffer.from(generatedSignature, "hex");
  const receivedBuffer = Buffer.from(signature || "", "hex");

  return (
    generatedBuffer.length === receivedBuffer.length &&
    generatedBuffer.length > 0 &&
    crypto.timingSafeEqual(generatedBuffer, receivedBuffer)
  );
};

const createRazorpayInstance = (credentials) => {
  if (!credentials?.keyId || !credentials?.keySecret) {
    throw new Error("Institute Razorpay credentials are not available.");
  }

  return new Razorpay({
    key_id: credentials.keyId,
    key_secret: credentials.keySecret,
  });
};

// CREATE ONLINE FEE PAYMENT ORDER
export const createInstituteOnlineFeePaymentOrderService = async (
  instituteId,
  userId,
  studentFeeId,
  amount,
) => {
  const parsedInstituteId = validatePositiveId(instituteId, "Institute ID");

  const parsedUserId = validatePositiveId(userId, "Institute User ID");

  const parsedStudentFeeId = validatePositiveId(studentFeeId, "Student Fee ID");

  const paymentAmount = Number(amount);

  if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    throw new Error("A valid payment amount is required.");
  }

  const amountInPaise = toPaise(paymentAmount);

  if (amountInPaise <= 0) {
    throw new Error("Payment amount is too small.");
  }

  // VERIFY ADMIN BELONGS TO INSTITUTE
  const admin = await prisma.user.findFirst({
    where: {
      id: parsedUserId,
      instituteId: parsedInstituteId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      role: true,
    },
  });

  if (!admin) {
    throw new Error("Authorized institute user not found.");
  }

  // GET INSTITUTE RAZORPAY CREDENTIALS
  const credentials =
    await getInstituteRazorpayCredentialsService(parsedInstituteId);

  const razorpay = createRazorpayInstance(credentials);

  // FIND FEE RECORD AND AUTOMATICALLY IDENTIFY STUDENT
  const studentFee = await prisma.studentFee.findFirst({
    where: {
      id: parsedStudentFeeId,
      instituteId: parsedInstituteId,
    },
    include: {
      student: true,
    },
  });

  if (!studentFee) {
    throw new Error("Student fee record not found.");
  }

  const studentId = Number(studentFee.studentId);
  const pendingAmount = Number(studentFee.pendingAmount);

  if (!Number.isFinite(pendingAmount) || pendingAmount <= 0) {
    throw new Error("No pending fee amount is available.");
  }

  if (paymentAmount > pendingAmount) {
    throw new Error("Payment amount cannot exceed the pending fee amount.");
  }

  const receiptNumber = generateReceiptNumber();

  // CREATE RAZORPAY ORDER
  const order = await razorpay.orders.create({
    amount: amountInPaise,
    currency: "INR",
    receipt: receiptNumber,
    notes: {
      instituteId: String(parsedInstituteId),
      studentId: String(studentId),
      studentFeeId: String(parsedStudentFeeId),
      collectedById: String(parsedUserId),
    },
  });

  // SAVE PENDING PAYMENT
  const payment = await prisma.$transaction(async (tx) => {
    const paymentRecord = await tx.feePayment.create({
      data: {
        instituteId: parsedInstituteId,
        studentId,
        studentFeeId: parsedStudentFeeId,
        amount: paymentAmount,
        paymentMethod: "RAZORPAY",
        status: "PENDING",
        transactionId: order.id,
        receiptNumber,
        notes: "Online Razorpay payment initiated by institute admin.",
        paidAt: null,
        collectedById: parsedUserId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId: parsedInstituteId,
        action: "ONLINE_FEE_PAYMENT_ORDER_CREATED",
        entityType: "FeePayment",
        entityId: String(paymentRecord.id),
        description: `Admin ${admin.name} initiated an online fee payment order of INR ${paymentAmount} for student ${studentId}.`,
      },
    });

    return paymentRecord;
  });

  return {
    paymentRecordId: payment.id,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: credentials.keyId,
    receiptNumber: payment.receiptNumber,
    studentName: studentFee.student?.name || "",
    feeTitle: studentFee.feeTitle,
    isTestMode: credentials.isTestMode,
  };
};

// VERIFY ONLINE FEE PAYMENT
export const verifyInstituteOnlineFeePaymentService = async (
  instituteId,
  userId,
  data,
) => {
  const parsedInstituteId = validatePositiveId(instituteId, "Institute ID");

  const parsedUserId = validatePositiveId(userId, "Institute User ID");

  const paymentRecordId = validatePositiveId(
    data.paymentRecordId,
    "Payment Record ID",
  );

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = data;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new Error("All Razorpay verification fields are required.");
  }

  // VERIFY ADMIN BELONGS TO INSTITUTE
  const admin = await prisma.user.findFirst({
    where: {
      id: parsedUserId,
      instituteId: parsedInstituteId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
    },
  });

  if (!admin) {
    throw new Error("Authorized institute user not found.");
  }

  // FIND PAYMENT USING INSTITUTE ID
  const paymentRecord = await prisma.feePayment.findFirst({
    where: {
      id: paymentRecordId,
      instituteId: parsedInstituteId,
    },
    include: {
      studentFee: true,
    },
  });

  if (!paymentRecord) {
    throw new Error("Payment record not found.");
  }

  // IDEMPOTENT VERIFICATION
  if (paymentRecord.status === "SUCCESS") {
    if (paymentRecord.transactionId === razorpay_payment_id) {
      return {
        success: true,
        alreadyVerified: true,
        payment: paymentRecord,
      };
    }

    throw new Error("This payment record has already been processed.");
  }

  if (paymentRecord.status !== "PENDING") {
    throw new Error("This payment is not available for verification.");
  }

  // MATCH RAZORPAY ORDER
  if (paymentRecord.transactionId !== razorpay_order_id) {
    throw new Error("Razorpay order ID does not match.");
  }

  // GET INSTITUTE RAZORPAY CREDENTIALS
  const credentials =
    await getInstituteRazorpayCredentialsService(parsedInstituteId);

  // VERIFY SIGNATURE
  const signatureValid = verifyRazorpaySignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
    keySecret: credentials.keySecret,
  });

  if (!signatureValid) {
    throw new Error("Invalid Razorpay payment signature.");
  }

  const razorpay = createRazorpayInstance(credentials);

  // VERIFY PAYMENT DIRECTLY WITH RAZORPAY
  const razorpayPayment = await razorpay.payments.fetch(razorpay_payment_id);

  if (razorpayPayment.order_id !== razorpay_order_id) {
    throw new Error("Razorpay payment order does not match.");
  }

  if (razorpayPayment.status !== "captured") {
    throw new Error("Razorpay payment has not been captured.");
  }

  if (Number(razorpayPayment.amount) !== toPaise(paymentRecord.amount)) {
    throw new Error("Razorpay payment amount does not match.");
  }

  if (razorpayPayment.currency !== "INR") {
    throw new Error("Razorpay payment currency does not match.");
  }

  // UPDATE PAYMENT AND FEE BALANCE
  const result = await prisma.$transaction(
    async (tx) => {
      const currentPayment = await tx.feePayment.findFirst({
        where: {
          id: paymentRecordId,
          instituteId: parsedInstituteId,
        },
        include: {
          studentFee: true,
        },
      });

      if (!currentPayment) {
        throw new Error("Payment record not found.");
      }

      // HANDLE DUPLICATE VERIFICATION
      if (currentPayment.status === "SUCCESS") {
        if (currentPayment.transactionId === razorpay_payment_id) {
          return {
            payment: currentPayment,
            alreadyVerified: true,
          };
        }

        throw new Error("This payment record has already been processed.");
      }

      if (currentPayment.status !== "PENDING") {
        throw new Error("This payment is no longer pending.");
      }

      const fee = await tx.studentFee.findFirst({
        where: {
          id: currentPayment.studentFeeId,
          instituteId: parsedInstituteId,
        },
      });

      if (!fee) {
        throw new Error("Student fee record not found.");
      }

      const currentPending = Number(fee.pendingAmount);
      const currentPaid = Number(fee.paidAmount);
      const verifiedAmount = Number(currentPayment.amount);

      if (verifiedAmount > currentPending) {
        throw new Error("Payment amount exceeds the remaining fee balance.");
      }

      const newPaidAmount = Number((currentPaid + verifiedAmount).toFixed(2));

      const newPendingAmount = Number(
        Math.max(0, currentPending - verifiedAmount).toFixed(2),
      );

      const newFeeStatus =
        newPendingAmount <= 0
          ? "PAID"
          : newPaidAmount > 0
            ? "PARTIAL"
            : "PENDING";

      // UPDATE PAYMENT
      const updatedPayment = await tx.feePayment.update({
        where: {
          id: paymentRecordId,
        },
        data: {
          status: "SUCCESS",
          transactionId: razorpay_payment_id,
          paidAt: new Date(),
          notes: "Online Razorpay payment verified successfully.",
          collectedById: parsedUserId,
        },
      });

      // UPDATE STUDENT FEE BALANCE
      await tx.studentFee.update({
        where: {
          id: fee.id,
        },
        data: {
          paidAmount: newPaidAmount,
          pendingAmount: newPendingAmount,
          status: newFeeStatus,
        },
      });

      // CREATE ADMIN AUDIT LOG
      await tx.auditLog.create({
        data: {
          actorType: "INSTITUTE_USER",
          instituteId: parsedInstituteId,
          action: "ONLINE_FEE_PAYMENT_SUCCESS",
          entityType: "FeePayment",
          entityId: String(updatedPayment.id),
          description: `Admin ${admin.name} verified online fee payment of INR ${verifiedAmount} for student ${currentPayment.studentId}.`,
        },
      });

      return {
        payment: updatedPayment,
        alreadyVerified: false,
      };
    },
    {
      isolationLevel: "Serializable",
    },
  );

  return {
    success: true,
    alreadyVerified: result.alreadyVerified,
    payment: result.payment,
  };
};

// MARK ONLINE PAYMENT FAILED

export const markInstituteOnlineFeePaymentFailedService = async (
  instituteId,
  userId,
  paymentRecordId,
) => {
  const parsedInstituteId = Number(instituteId);
  const parsedUserId = Number(userId);
  const parsedPaymentRecordId = Number(paymentRecordId);

  if (
    !Number.isInteger(parsedInstituteId) ||
    !Number.isInteger(parsedUserId) ||
    !Number.isInteger(parsedPaymentRecordId)
  ) {
    throw new Error("Valid payment details are required.");
  }

  // Verify institute admin
  const admin = await prisma.user.findFirst({
    where: {
      id: parsedUserId,
      instituteId: parsedInstituteId,
      isActive: true,
    },
    select: {
      id: true,
      instituteId: true,
    },
  });

  if (!admin) {
    throw new Error("Institute admin not found.");
  }

  // Find payment record
  const paymentRecord = await prisma.feePayment.findFirst({
    where: {
      id: parsedPaymentRecordId,
      instituteId: parsedInstituteId,
    },
  });

  if (!paymentRecord) {
    throw new Error("Payment record not found.");
  }

  // Never change a successful payment to FAILED
  if (paymentRecord.status === "SUCCESS") {
    throw new Error("A successful payment cannot be marked as failed.");
  }

  // Idempotent response
  if (paymentRecord.status === "FAILED") {
    return {
      success: true,
      alreadyFailed: true,
      message: "Payment is already marked as failed.",
      paymentRecordId: paymentRecord.id,
      status: "FAILED",
    };
  }

  if (paymentRecord.status !== "PENDING") {
    throw new Error("Payment is not in a pending state.");
  }

  const orderId = paymentRecord.transactionId;

  if (!orderId) {
    throw new Error("Razorpay order ID is missing.");
  }

  // Get institute-specific Razorpay credentials
  const gateway = await prisma.paymentGateway.findUnique({
    where: {
      instituteId: parsedInstituteId,
    },
  });

  if (!gateway || !gateway.isActive) {
    throw new Error("Institute payment gateway is not available.");
  }

  // Use your existing credential decryption helper here.
  // Do not use platform Razorpay credentials for institute payments.
  const keySecret = decryptGatewaySecret(gateway.keySecretEncrypted);

  const razorpay = new Razorpay({
    key_id: gateway.keyId,
    key_secret: keySecret,
  });

  let orderPayments;

  try {
    // Fetch all Razorpay payments associated with this order.
    orderPayments = await razorpay.orders.fetchPayments(orderId);
  } catch (error) {
    // If Razorpay cannot confirm the payment state,
    // keep the local record PENDING.
    throw new Error(
      "Unable to confirm Razorpay payment status. Payment remains pending.",
    );
  }

  const payments = orderPayments?.items || [];

  if (!payments.length) {
    throw new Error(
      "No final payment status found on Razorpay. Payment remains pending.",
    );
  }

  // Any captured payment means this order must not be marked FAILED.
  const capturedPayment = payments.find(
    (payment) => payment.status === "captured",
  );

  if (capturedPayment) {
    throw new Error(
      "Razorpay has a captured payment for this order. Verify or reconcile the payment before updating its status.",
    );
  }

  // Authorized, created, or pending payments are not final failures.
  const unresolvedPayment = payments.find((payment) =>
    ["authorized", "created", "pending"].includes(payment.status),
  );

  if (unresolvedPayment) {
    throw new Error(
      "Razorpay payment is not in a final failed state. Payment remains pending.",
    );
  }

  // Mark FAILED only when every payment attempt is definitively failed.
  const allPaymentsFailed = payments.every(
    (payment) => payment.status === "failed",
  );

  if (!allPaymentsFailed) {
    throw new Error(
      "Razorpay payment status is not confirmed as failed. Payment remains pending.",
    );
  }

  // Conditional update prevents overwriting a concurrent SUCCESS update.
  const result = await prisma.feePayment.updateMany({
    where: {
      id: parsedPaymentRecordId,
      instituteId: parsedInstituteId,
      status: "PENDING",
      transactionId: orderId,
    },
    data: {
      status: "FAILED",
    },
  });

  if (result.count === 0) {
    const latestPayment = await prisma.feePayment.findFirst({
      where: {
        id: parsedPaymentRecordId,
        instituteId: parsedInstituteId,
      },
    });

    if (latestPayment?.status === "SUCCESS") {
      throw new Error(
        "Payment was successfully captured. It cannot be marked as failed.",
      );
    }

    if (latestPayment?.status === "FAILED") {
      return {
        success: true,
        alreadyFailed: true,
        message: "Payment is already marked as failed.",
        paymentRecordId: latestPayment.id,
        status: "FAILED",
      };
    }

    throw new Error(
      "Payment status changed during reconciliation. Please refresh the payment record.",
    );
  }

  await prisma.auditLog.create({
    data: {
      actorType: "INSTITUTE_USER",
      instituteId: parsedInstituteId,
      action: "ONLINE_FEE_PAYMENT_FAILED",
      entityType: "FeePayment",
      entityId: String(parsedPaymentRecordId),
      description:
        "Online fee payment marked as failed after confirming all Razorpay payment attempts had failed.",
    },
  });

  return {
    success: true,
    message: "Payment marked as failed.",
    paymentRecordId: parsedPaymentRecordId,
    status: "FAILED",
  };
};
