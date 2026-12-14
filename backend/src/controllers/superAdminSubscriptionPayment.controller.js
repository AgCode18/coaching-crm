import {
  createSubscriptionPaymentOrderService,
  verifySubscriptionPaymentService,
  markSubscriptionPaymentFailedService,
  getAllSubscriptionPaymentsService,
  getSubscriptionPaymentByIdService,
} from "../services/superAdminSubscriptionPayment.service.js";

const handleError = (res, error) => {
  console.error(error);

  if (error.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "Payment transaction already exists.",
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Payment record not found.",
    });
  }

  const validationErrors = [
    "Invalid subscription ID.",
    "Subscription not found.",
    "Institute is not active.",
    "Selected subscription plan is inactive.",
    "This subscription cannot be paid.",
    "A payment order already exists for this subscription. Complete or resolve the existing payment first.",
    "Invalid subscription amount.",
    "Razorpay payment verification details are required.",
    "Payment record not found.",
    "Invalid Razorpay payment signature.",
    "Razorpay payment is not captured or details do not match.",
    "This order has already been completed.",
    "Razorpay order ID is required.",
    "A successful payment cannot be marked as failed.",
    "Invalid payment status filter.",
    "Invalid institute ID.",
    "Invalid payment ID.",
    "Invalid subscription ID.",
  ];

  if (validationErrors.includes(error.message)) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
};

// CREATE PAYMENT ORDER
export const createSubscriptionPaymentOrder = async (req, res) => {
  try {
    const result = await createSubscriptionPaymentOrderService(
      req.body.subscriptionId,
    );

    return res.status(201).json({
      success: true,
      message: "Razorpay order created successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// VERIFY PAYMENT
export const verifySubscriptionPayment = async (req, res) => {
  try {
    const payment = await verifySubscriptionPaymentService(req.body);

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully.",
      data: payment,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// MARK PAYMENT FAILED
export const markSubscriptionPaymentFailed = async (req, res) => {
  try {
    const payment = await markSubscriptionPaymentFailedService(
      req.body.orderId,
      req.body.paymentId,
    );

    return res.status(200).json({
      success: true,
      message: "Payment status updated.",
      data: payment,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET ALL PAYMENTS
export const getAllSubscriptionPayments = async (req, res) => {
  try {
    const result = await getAllSubscriptionPaymentsService(req.query);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET PAYMENT BY ID
export const getSubscriptionPaymentById = async (req, res) => {
  try {
    const payment = await getSubscriptionPaymentByIdService(req.params.id);

    return res.status(200).json({
      success: true,
      data: payment,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
