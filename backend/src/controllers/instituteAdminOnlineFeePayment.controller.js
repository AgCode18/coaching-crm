import {
  createAdminOnlineFeePaymentOrderService,
  verifyAdminOnlineFeePaymentService,
  markAdminOnlineFeePaymentFailedService,
} from "../services/instituteAdminOnlineFeePayment.service.js";

const handleError = (res, error) => {
  const message = error.message || "Something went wrong.";

  const lowerMessage = message.toLowerCase();

  const statusCode = lowerMessage.includes("not found")
    ? 404
    : lowerMessage.includes("invalid") ||
        lowerMessage.includes("required") ||
        lowerMessage.includes("cannot") ||
        lowerMessage.includes("must") ||
        lowerMessage.includes("exceeds") ||
        lowerMessage.includes("already")
      ? 400
      : 500;

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

// Create online fee payment order
export const createAdminOnlineFeePaymentOrder = async (req, res) => {
  try {
    const instituteId = Number(req.user?.instituteId);
    const { studentFeeId, amount } = req.body;

    if (!instituteId || !studentFeeId || amount === undefined) {
      return res.status(400).json({
        success: false,
        message: "Student fee ID and payment amount are required.",
      });
    }

    const data = await createAdminOnlineFeePaymentOrderService(
      instituteId,
      req.user.id,
      studentFeeId,
      amount,
    );

    return res.status(201).json({
      success: true,
      message: "Online payment order created successfully.",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Verify online fee payment
export const verifyAdminOnlineFeePayment = async (req, res) => {
  try {
    const instituteId = Number(req.user?.instituteId);

    if (!instituteId) {
      return res.status(401).json({
        success: false,
        message: "Institute authentication required.",
      });
    }

    const data = await verifyAdminOnlineFeePaymentService(
      instituteId,
      req.user.id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: data.alreadyVerified
        ? "Payment was already verified."
        : "Online payment verified successfully.",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Mark online fee payment as failed
export const markAdminOnlineFeePaymentFailed = async (req, res) => {
  try {
    const instituteId = Number(req.user?.instituteId);
    const { paymentRecordId } = req.body;

    if (!instituteId || !paymentRecordId) {
      return res.status(400).json({
        success: false,
        message: "Payment record ID is required.",
      });
    }

    const data = await markAdminOnlineFeePaymentFailedService(
      instituteId,
      req.user.id,
      paymentRecordId,
    );

    return res.status(200).json({
      success: true,
      message: "Payment failure status updated.",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
