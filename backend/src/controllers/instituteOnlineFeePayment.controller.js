import {
  createInstituteOnlineFeePaymentOrderService,
  verifyInstituteOnlineFeePaymentService,
  markInstituteOnlineFeePaymentFailedService,
} from "../services/instituteOnlineFeePayment.service.js";

const handleError = (res, error) => {
  const message = error?.message || "Something went wrong.";
  const normalized = message.toLowerCase();

  let statusCode = 500;

  if (normalized.includes("not found")) {
    statusCode = 404;
  } else if (
    normalized.includes("invalid") ||
    normalized.includes("required") ||
    normalized.includes("cannot") ||
    normalized.includes("missing") ||
    normalized.includes("not available") ||
    normalized.includes("not been captured") ||
    normalized.includes("do not match") ||
    normalized.includes("already") ||
    normalized.includes("exceed") ||
    normalized.includes("no pending")
  ) {
    statusCode = 400;
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

// GET AUTHENTICATED INSTITUTE ADMIN CONTEXT
const getInstituteContext = (req) => {
  const instituteId = Number(req.user?.instituteId);
  const userId = Number(req.user?.id);

  if (!Number.isInteger(instituteId) || instituteId <= 0) {
    throw new Error("Valid institute authentication is required.");
  }

  if (!Number.isInteger(userId) || userId <= 0) {
    throw new Error("Valid institute user authentication is required.");
  }

  return { instituteId, userId };
};

// CREATE ONLINE FEE PAYMENT ORDER
export const createOnlineFeePaymentOrder = async (req, res) => {
  try {
    const { instituteId, userId } = getInstituteContext(req);

    const { studentFeeId, amount } = req.body;

    if (
      !studentFeeId ||
      amount === undefined ||
      amount === null ||
      Number(amount) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Student fee ID and valid payment amount are required.",
      });
    }

    const result = await createInstituteOnlineFeePaymentOrderService(
      instituteId,
      userId,
      Number(studentFeeId),
      Number(amount),
    );

    return res.status(201).json({
      success: true,
      message: "Online fee payment order created successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// VERIFY ONLINE FEE PAYMENT
export const verifyOnlineFeePayment = async (req, res) => {
  try {
    const { instituteId, userId } = getInstituteContext(req);

    const {
      paymentRecordId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !paymentRecordId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Payment record ID and Razorpay verification fields are required.",
      });
    }

    const result = await verifyInstituteOnlineFeePaymentService(
      instituteId,
      userId,
      {
        paymentRecordId: Number(paymentRecordId),
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      },
    );

    return res.status(200).json({
      success: true,
      message: result.alreadyVerified
        ? "Payment was already verified."
        : "Online fee payment verified successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// MARK ONLINE PAYMENT FAILED

export const markOnlineFeePaymentFailed = async (req, res) => {
  try {
    const instituteId = Number(req.user?.instituteId);
    const userId = Number(req.user?.id);
    const paymentRecordId = Number(req.body?.paymentRecordId);

    if (
      !Number.isInteger(instituteId) ||
      !Number.isInteger(userId) ||
      !Number.isInteger(paymentRecordId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid payment details are required.",
      });
    }

    const result = await markInstituteOnlineFeePaymentFailedService(
      instituteId,
      userId,
      paymentRecordId,
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: {
        paymentRecordId: result.paymentRecordId,
        status: result.status,
        alreadyFailed: result.alreadyFailed || false,
      },
    });
  } catch (error) {
    const message = error?.message || "Unable to update payment status.";

    const normalized = message.toLowerCase();

    let statusCode = 500;

    if (normalized.includes("not found")) {
      statusCode = 404;
    } else if (
      normalized.includes("required") ||
      normalized.includes("valid") ||
      normalized.includes("cannot") ||
      normalized.includes("not in a pending") ||
      normalized.includes("captured") ||
      normalized.includes("not confirmed") ||
      normalized.includes("remains pending") ||
      normalized.includes("status changed") ||
      normalized.includes("not available")
    ) {
      statusCode = 409;
    }

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
