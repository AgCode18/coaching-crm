import {
  createInstituteRenewalOrderService,
  verifyInstituteRenewalPaymentService,
  markInstituteRenewalPaymentFailedService,
} from "../services/instituteSubscriptionPayment.service.js";

// COMMON ERROR HANDLER
const handleError = (res, error) => {
  const message = error?.message || "Something went wrong.";
  const normalizedMessage = message.toLowerCase();

  let statusCode = 500;

  if (normalizedMessage.includes("not found")) {
    statusCode = 404;
  } else if (
    normalizedMessage.includes("invalid") ||
    normalizedMessage.includes("required") ||
    normalizedMessage.includes("cannot") ||
    normalizedMessage.includes("missing") ||
    normalizedMessage.includes("not active") ||
    normalizedMessage.includes("not available") ||
    normalizedMessage.includes("not been captured") ||
    normalizedMessage.includes("do not match") ||
    normalizedMessage.includes("already")
  ) {
    statusCode = 400;
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

// CREATE RENEWAL ORDER
export const createInstituteRenewalOrder = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    const userId = req.user.id;
    const { subscriptionId } = req.body;

    const parsedSubscriptionId = Number(subscriptionId);

    if (
      !subscriptionId ||
      !Number.isInteger(parsedSubscriptionId) ||
      parsedSubscriptionId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid Subscription ID is required.",
      });
    }

    const result = await createInstituteRenewalOrderService(
      instituteId,
      parsedSubscriptionId,
      userId,
    );

    return res.status(201).json({
      success: true,
      message: "Renewal payment order created successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// VERIFY RENEWAL PAYMENT
export const verifyInstituteRenewalPayment = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;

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
          "Payment record ID and all Razorpay verification fields are required.",
      });
    }

    const result = await verifyInstituteRenewalPaymentService(instituteId, {
      paymentRecordId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    });

    return res.status(200).json({
      success: true,
      message: result.alreadyVerified
        ? "Payment was already verified."
        : "Subscription renewed successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// MARK PAYMENT FAILED
export const markInstituteRenewalPaymentFailed = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    const { paymentRecordId } = req.body;

    if (!paymentRecordId) {
      return res.status(400).json({
        success: false,
        message: "Payment record ID is required.",
      });
    }

    const payment = await markInstituteRenewalPaymentFailedService(
      instituteId,
      { paymentRecordId },
    );

    return res.status(200).json({
      success: true,
      message: "Payment failure status updated.",
      data: payment,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
