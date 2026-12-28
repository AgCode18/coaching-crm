
import crypto from "crypto";

import prisma from "../config/prisma.js";
import { getRazorpayClient } from "../config/razorpay.js";

// Platform Razorpay credentials.
// Institute student fee payment credentials are not used here.
const PLATFORM_KEY_ID = process.env.RAZORPAY_KEY_ID;
const PLATFORM_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

// Convert rupees to paise
const toPaise = (amount) => {
  return Math.round(Number(amount) * 100);
};

// Verify Razorpay payment signature
const verifySignature = (orderId, paymentId, signature) => {
  if (!PLATFORM_KEY_SECRET || !signature) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", PLATFORM_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest();

  let receivedSignature;

  try {
    receivedSignature = Buffer.from(signature, "hex");
  } catch {
    return false;
  }

  return (
    receivedSignature.length === expectedSignature.length &&
    crypto.timingSafeEqual(expectedSignature, receivedSignature)
  );
};

// CREATE RENEWAL PAYMENT ORDER
export const createInstituteRenewalOrderService = async (
  instituteId,
  subscriptionId,
  userId
) => {
  const numericInstituteId = Number(instituteId);
  const numericSubscriptionId = Number(subscriptionId);

  if (
    !Number.isInteger(numericInstituteId) ||
    !Number.isInteger(numericSubscriptionId)
  ) {
    throw new Error("Invalid institute or subscription ID.");
  }

  if (!PLATFORM_KEY_ID || !PLATFORM_KEY_SECRET) {
    throw new Error("Platform payment gateway is not configured.");
  }
  const razorpay = getRazorpayClient();

  const institute = await prisma.institute.findUnique({
    where: { id: numericInstituteId },
    select: {
      id: true,
      name: true,
      status: true,
    },
  });

  if (!institute || institute.status !== "ACTIVE") {
    throw new Error("Institute is not active.");
  }

  const subscription = await prisma.subscription.findFirst({
    where: {
      id: numericSubscriptionId,
      instituteId: numericInstituteId,
    },
    include: {
      plan: true,
    },
  });

  if (!subscription) {
    throw new Error("Subscription not found.");
  }

  if (!["ACTIVE", "TRIAL", "EXPIRED"].includes(subscription.status)) {
    throw new Error("This subscription cannot be renewed.");
  }

  if (!subscription.plan || !subscription.plan.isActive) {
    throw new Error("Subscription plan is not available.");
  }

  const amount = Number(
    subscription.plan.price ?? subscription.amount
  );

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid subscription amount.");
  }

  const amountInPaise = toPaise(amount);

  if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
    throw new Error("Invalid payment amount.");
  }

  // Reuse an existing unpaid order when possible.
  const existingPayment = await prisma.subscriptionPayment.findFirst({
    where: {
      instituteId: numericInstituteId,
      subscriptionId: numericSubscriptionId,
      status: {
        in: ["CREATED", "PENDING"],
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (existingPayment?.orderId) {
    try {
      const existingOrder = await razorpay.orders.fetch(
        existingPayment.orderId
      );

      if (
        existingOrder.status === "created" &&
        Number(existingOrder.amount) === amountInPaise
      ) {
        return {
          payment: existingPayment,
          order: existingOrder,

          // Frontend expected fields
          keyId: PLATFORM_KEY_ID,
          orderId: existingOrder.id,
          amount: existingOrder.amount,
          currency: existingOrder.currency,
          instituteName: institute.name,
          subscriptionId: numericSubscriptionId,
          paymentRecordId: existingPayment.id,
        };
      }
    } catch (error) {
      // Create a fresh order if the old order is unavailable.
    }
  }

  // Create Razorpay order
  const receipt = `I${numericInstituteId}S${numericSubscriptionId}_${crypto
    .randomBytes(4)
    .toString("hex")}`;

  const order = await razorpay.orders.create({
    amount: amountInPaise,
    currency: "INR",
    receipt: receipt.slice(0, 40),
    notes: {
      instituteId: String(numericInstituteId),
      subscriptionId: String(numericSubscriptionId),
      userId: String(userId || ""),
      instituteName: institute.name,
      purpose: "INSTITUTE_SUBSCRIPTION_RENEWAL",
    },
  });

  const payment = await prisma.subscriptionPayment.create({
    data: {
      instituteId: numericInstituteId,
      subscriptionId: numericSubscriptionId,
      amount,
      currency: "INR",
      status: "CREATED",
      provider: "RAZORPAY",
      orderId: order.id,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorType: "INSTITUTE_USER",
      instituteId: numericInstituteId,
      action: "SUBSCRIPTION_RENEWAL_ORDER_CREATED",
      entityType: "SubscriptionPayment",
      entityId: payment.id,
      description: "Subscription renewal payment order created.",
    },
  });

  return {
    payment,
    order,

    // Frontend expected fields
    keyId: PLATFORM_KEY_ID,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    instituteName: institute.name,
    subscriptionId: numericSubscriptionId,
    paymentRecordId: payment.id,
  };
};

// VERIFY PAYMENT AND ACTIVATE / EXTEND SUBSCRIPTION
export const verifyInstituteRenewalPaymentService = async (
  instituteId,
  data
) => {
  const numericInstituteId = Number(instituteId);
  const paymentRecordId = Number(data.paymentRecordId);

  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = data;

  if (
    !Number.isInteger(numericInstituteId) ||
    !Number.isInteger(paymentRecordId) ||
    !razorpay_order_id ||
    !razorpay_payment_id ||
    !razorpay_signature
  ) {
    throw new Error("Required payment verification details are missing.");
  }

  if (!PLATFORM_KEY_SECRET) {
    throw new Error("Platform payment gateway is not configured.");
  }
  const razorpay = getRazorpayClient();

  const paymentRecord = await prisma.subscriptionPayment.findFirst({
    where: {
      id: paymentRecordId,
      instituteId: numericInstituteId,
      orderId: razorpay_order_id,
    },
    include: {
      subscription: {
        include: {
          plan: true,
        },
      },
    },
  });

  if (!paymentRecord) {
    throw new Error("Payment record not found.");
  }

  // Idempotency: do not extend subscription twice.
  if (paymentRecord.status === "SUCCESS") {
    if (paymentRecord.paymentId !== razorpay_payment_id) {
      throw new Error("Payment record does not match.");
    }

    return {
      success: true,
      alreadyVerified: true,
      payment: paymentRecord,
      subscription: paymentRecord.subscription,
    };
  }

  if (!["CREATED", "PENDING"].includes(paymentRecord.status)) {
    throw new Error("This payment cannot be verified.");
  }

  const validSignature = verifySignature(
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature
  );

  if (!validSignature) {
    throw new Error("Invalid Razorpay payment signature.");
  }

  // Verify directly with Razorpay
  const razorpayPayment = await razorpay.payments.fetch(
    razorpay_payment_id
  );

  if (
    razorpayPayment.order_id !== razorpay_order_id ||
    Number(razorpayPayment.amount) !== toPaise(paymentRecord.amount) ||
    razorpayPayment.currency !== paymentRecord.currency
  ) {
    throw new Error("Payment details do not match the order.");
  }

  if (razorpayPayment.status !== "captured") {
    throw new Error("Payment has not been captured yet.");
  }

  const subscription = paymentRecord.subscription;

  if (!subscription || !subscription.plan) {
    throw new Error("Subscription plan not found.");
  }

  if (!["ACTIVE", "TRIAL", "EXPIRED"].includes(subscription.status)) {
    throw new Error("Subscription cannot be activated.");
  }

  if (!subscription.plan.isActive) {
    throw new Error("Subscription plan is no longer active.");
  }

  if (
    !Number.isInteger(Number(subscription.plan.durationDays)) ||
    Number(subscription.plan.durationDays) <= 0
  ) {
    throw new Error("Invalid subscription duration.");
  }

  const now = new Date();

  const existingEndDate = subscription.endDate
    ? new Date(subscription.endDate)
    : now;

  const renewalStart =
    existingEndDate > now ? existingEndDate : now;

  const renewalEnd = new Date(renewalStart);

  renewalEnd.setDate(
    renewalEnd.getDate() + Number(subscription.plan.durationDays)
  );

  const result = await prisma.$transaction(async (tx) => {
    // Claim payment once to prevent duplicate renewal.
    const claimedPayment = await tx.subscriptionPayment.updateMany({
      where: {
        id: paymentRecord.id,
        instituteId: numericInstituteId,
        status: {
          in: ["CREATED", "PENDING"],
        },
      },
      data: {
        status: "SUCCESS",
        paymentId: razorpay_payment_id,
        transactionId:
          razorpayPayment.acquirer_data?.bank_transaction_id ||
          razorpay_payment_id,
        paidAt: now,
      },
    });

    if (claimedPayment.count === 0) {
      const latestPayment = await tx.subscriptionPayment.findUnique({
        where: {
          id: paymentRecord.id,
        },
      });

      if (
        latestPayment?.status === "SUCCESS" &&
        latestPayment.paymentId === razorpay_payment_id
      ) {
        const latestSubscription = await tx.subscription.findUnique({
          where: {
            id: paymentRecord.subscriptionId,
          },
        });

        return {
          payment: latestPayment,
          subscription: latestSubscription,
          alreadyVerified: true,
        };
      }

      throw new Error("Payment has already been processed.");
    }

    const updatedSubscription = await tx.subscription.update({
      where: {
        id: subscription.id,
      },
      data: {
        status: "ACTIVE",
        startDate:
          !subscription.endDate || existingEndDate <= now
            ? now
            : subscription.startDate,
        endDate: renewalEnd,
        amount: paymentRecord.amount,
      },
    });

    const updatedPayment = await tx.subscriptionPayment.findUnique({
      where: {
        id: paymentRecord.id,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId: numericInstituteId,
        action: "SUBSCRIPTION_RENEWAL_SUCCESS",
        entityType: "Subscription",
        entityId: subscription.id,
        description: "Subscription renewed successfully through Razorpay.",
      },
    });

    return {
      payment: updatedPayment,
      subscription: updatedSubscription,
      alreadyVerified: false,
    };
  });

  return {
    success: true,
    ...result,
  };
};

// MARK PAYMENT AS FAILED
export const markInstituteRenewalPaymentFailedService = async (
  instituteId,
  data
) => {
  const numericInstituteId = Number(instituteId);
  const paymentRecordId = Number(data.paymentRecordId);

  if (
    !Number.isInteger(numericInstituteId) ||
    !Number.isInteger(paymentRecordId)
  ) {
    throw new Error("Invalid payment record.");
  }

  const payment = await prisma.subscriptionPayment.findFirst({
    where: {
      id: paymentRecordId,
      instituteId: numericInstituteId,
    },
  });

  if (!payment) {
    throw new Error("Payment record not found.");
  }

  if (payment.status === "SUCCESS") {
    throw new Error("A successful payment cannot be marked as failed.");
  }

  if (["FAILED", "REFUNDED"].includes(payment.status)) {
    return payment;
  }

  const updatedPayment = await prisma.subscriptionPayment.updateMany({
    where: {
      id: payment.id,
      instituteId: numericInstituteId,
      status: {
        in: ["CREATED", "PENDING"],
      },
    },
    data: {
      status: "FAILED",
    },
  });

  if (updatedPayment.count === 0) {
    throw new Error("Payment status has already been updated.");
  }

  return prisma.subscriptionPayment.findUnique({
    where: {
      id: payment.id,
    },
  });
};
