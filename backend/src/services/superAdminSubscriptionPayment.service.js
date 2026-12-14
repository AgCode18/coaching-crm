import crypto from "crypto";
import prisma from "../config/prisma.js";
import { getRazorpayClient } from "../config/razorpay.js";

const validId = (id) => {
  const value = Number(id);
  return Number.isInteger(value) && value > 0 ? value : null;
};

const verifySignature = (orderId, paymentId, signature) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;

  if (!secret || !signature) return false;

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const expected = Buffer.from(expectedSignature, "hex");
  const received = Buffer.from(signature, "hex");

  return (
    expected.length === received.length &&
    crypto.timingSafeEqual(expected, received)
  );
};

// CREATE RAZORPAY ORDER
export const createSubscriptionPaymentOrderService = async (subscriptionId) => {
  const id = validId(subscriptionId);

  if (!id) {
    throw new Error("Invalid subscription ID.");
  }

  const subscription = await prisma.subscription.findUnique({
    where: { id },
    include: {
      institute: true,
      plan: true,
    },
  });

  if (!subscription) {
    throw new Error("Subscription not found.");
  }

  if (subscription.institute.status !== "ACTIVE") {
    throw new Error("Institute is not active.");
  }

  if (!subscription.plan.isActive) {
    throw new Error("Selected subscription plan is inactive.");
  }

  if (["SUSPENDED", "CANCELLED"].includes(subscription.status)) {
    throw new Error("This subscription cannot be paid.");
  }

  const pendingPayment = await prisma.subscriptionPayment.findFirst({
    where: {
      subscriptionId: id,
      status: { in: ["CREATED", "PENDING"] },
    },
    orderBy: { createdAt: "desc" },
  });

  if (pendingPayment) {
    throw new Error(
      "A payment order already exists for this subscription. Complete or resolve the existing payment first.",
    );
  }

  const amount = Number(subscription.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid subscription amount.");
  }

  const amountInPaise = Math.round(amount * 100);

  const order = await getRazorpayClient().orders.create({
    amount: amountInPaise,
    currency: "INR",
    receipt: `SUB-${id}-${Date.now()}`,
    notes: {
      subscriptionId: String(id),
      instituteId: String(subscription.instituteId),
      planId: String(subscription.planId),
    },
  });

  const payment = await prisma.subscriptionPayment.create({
    data: {
      instituteId: subscription.instituteId,
      subscriptionId: id,
      amount: subscription.amount,
      currency: "INR",
      status: "CREATED",
      provider: "RAZORPAY",
      orderId: order.id,
    },
  });

  return {
    payment,
    razorpayOrder: {
      id: order.id,
      amount: order.amount,
      currency: order.currency,
    },
    keyId: process.env.RAZORPAY_KEY_ID,
    institute: {
      id: subscription.institute.id,
      name: subscription.institute.name,
    },
    plan: {
      id: subscription.plan.id,
      name: subscription.plan.name,
    },
  };
};

// VERIFY RAZORPAY PAYMENT
export const verifySubscriptionPaymentService = async (data) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = data;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new Error("Razorpay payment verification details are required.");
  }

  const paymentRecord = await prisma.subscriptionPayment.findUnique({
    where: { orderId: razorpay_order_id },
    include: {
      subscription: {
        include: {
          plan: true,
          institute: true,
        },
      },
    },
  });

  if (!paymentRecord) {
    throw new Error("Payment record not found.");
  }

  if (paymentRecord.status === "SUCCESS") {
    if (paymentRecord.paymentId === razorpay_payment_id) {
      return paymentRecord;
    }

    throw new Error("This order has already been completed.");
  }

  if (
    !verifySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)
  ) {
    await prisma.subscriptionPayment.update({
      where: { id: paymentRecord.id },
      data: { status: "FAILED" },
    });

    throw new Error("Invalid Razorpay payment signature.");
  }

  // Confirm payment details directly with Razorpay.
  const razorpayPayment = await getRazorpayClient().payments.fetch(
    razorpay_payment_id,
  );

  if (
    razorpayPayment.order_id !== razorpay_order_id ||
    razorpayPayment.status !== "captured" ||
    razorpayPayment.amount !== Math.round(Number(paymentRecord.amount) * 100) ||
    razorpayPayment.currency !== paymentRecord.currency
  ) {
    throw new Error(
      "Razorpay payment is not captured or details do not match.",
    );
  }

  const subscription = paymentRecord.subscription;

  if (subscription.institute.status !== "ACTIVE") {
    throw new Error("Institute is not active.");
  }

  return prisma.$transaction(async (tx) => {
    const latestPayment = await tx.subscriptionPayment.findUnique({
      where: { id: paymentRecord.id },
    });

    if (latestPayment.status === "SUCCESS") {
      if (latestPayment.paymentId === razorpay_payment_id) {
        return latestPayment;
      }

      throw new Error("This order has already been completed.");
    }

    const now = new Date();

    const baseDate = subscription.endDate > now ? subscription.endDate : now;

    const endDate = new Date(baseDate);
    endDate.setDate(endDate.getDate() + subscription.plan.durationDays);

    const updatedPayment = await tx.subscriptionPayment.update({
      where: { id: paymentRecord.id },
      data: {
        status: "SUCCESS",
        paymentId: razorpay_payment_id,
        transactionId: razorpay_payment_id,
        paidAt: now,
      },
    });

    await tx.subscription.update({
      where: { id: subscription.id },
      data: {
        status: "ACTIVE",
        startDate: now,
        endDate,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SYSTEM",
        instituteId: subscription.instituteId,
        action: "SUBSCRIPTION_PAYMENT_SUCCESS",
        entityType: "SubscriptionPayment",
        entityId: String(paymentRecord.id),
        description: `Subscription payment of INR ${paymentRecord.amount} completed.`,
      },
    });

    return updatedPayment;
  });
};

// MARK PAYMENT AS FAILED
export const markSubscriptionPaymentFailedService = async (
  orderId,
  paymentId,
) => {
  if (!orderId) {
    throw new Error("Razorpay order ID is required.");
  }

  const payment = await prisma.subscriptionPayment.findUnique({
    where: { orderId },
  });

  if (!payment) {
    throw new Error("Payment record not found.");
  }

  if (payment.status === "SUCCESS") {
    throw new Error("A successful payment cannot be marked as failed.");
  }

  return prisma.subscriptionPayment.update({
    where: { id: payment.id },
    data: {
      status: "FAILED",
      ...(paymentId ? { transactionId: paymentId } : {}),
    },
  });
};

// GET ALL SUBSCRIPTION PAYMENTS
export const getAllSubscriptionPaymentsService = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const allowedStatuses = [
    "CREATED",
    "PENDING",
    "SUCCESS",
    "FAILED",
    "REFUNDED",
  ];

  const where = {};

  if (query.status) {
    if (!allowedStatuses.includes(query.status)) {
      throw new Error("Invalid payment status filter.");
    }

    where.status = query.status;
  }

  if (query.instituteId) {
    const instituteId = validId(query.instituteId);

    if (!instituteId) {
      throw new Error("Invalid institute ID.");
    }

    where.instituteId = instituteId;
  }

  if (query.subscriptionId) {
    const subscriptionId = validId(query.subscriptionId);

    if (!subscriptionId) {
      throw new Error("Invalid subscription ID.");
    }

    where.subscriptionId = subscriptionId;
  }

  const [payments, total] = await prisma.$transaction([
    prisma.subscriptionPayment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        institute: {
          select: {
            id: true,
            name: true,
            instituteCode: true,
            email: true,
          },
        },
        subscription: {
          include: {
            plan: true,
          },
        },
      },
    }),
    prisma.subscriptionPayment.count({ where }),
  ]);

  return {
    payments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// GET PAYMENT BY ID
export const getSubscriptionPaymentByIdService = async (id) => {
  const paymentId = validId(id);

  if (!paymentId) {
    throw new Error("Invalid payment ID.");
  }

  const payment = await prisma.subscriptionPayment.findUnique({
    where: { id: paymentId },
    include: {
      institute: true,
      subscription: {
        include: {
          plan: true,
        },
      },
    },
  });

  if (!payment) {
    throw new Error("Payment record not found.");
  }

  return payment;
};
