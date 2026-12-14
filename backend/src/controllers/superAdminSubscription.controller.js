
import {
  createSubscriptionService,
  getAllSubscriptionsService,
  getSubscriptionByIdService,
  updateSubscriptionStatusService,
  extendSubscriptionService,
} from "../services/superAdminSubscription.service.js";

const handleError = (res, error) => {
  console.error(error);

  if (error.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Record not found.",
    });
  }

  if (error.code === "P2003") {
    return res.status(400).json({
      success: false,
      message: "Invalid related record.",
    });
  }

  const validationErrors = [
    "Valid institute ID is required.",
    "Valid plan ID is required.",
    "New subscription status must be ACTIVE or TRIAL.",
    "Institute not found.",
    "Plan not found.",
    "Subscription not found.",
    "Invalid subscription ID.",
    "Invalid institute ID.",
    "Invalid plan ID.",
    "Invalid subscription status filter.",
    "Invalid subscription status.",
    "Subscription cannot be assigned to an inactive institute.",
    "Selected plan is inactive.",
    "Extension days must be between 1 and 3650.",
    "Suspended or cancelled subscriptions cannot be extended.",
    "Institute already has an active subscription. Extend or update the existing subscription.",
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

// CREATE SUBSCRIPTION
export const createSubscription = async (req, res) => {
  try {
    const subscription = await createSubscriptionService(
      req.body,
      req.superAdmin.id
    );

    return res.status(201).json({
      success: true,
      message: "Subscription assigned successfully.",
      data: subscription,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET ALL SUBSCRIPTIONS
export const getAllSubscriptions = async (req, res) => {
  try {
    const result = await getAllSubscriptionsService(req.query);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET SUBSCRIPTION BY ID
export const getSubscriptionById = async (req, res) => {
  try {
    const subscription = await getSubscriptionByIdService(req.params.id);

    return res.status(200).json({
      success: true,
      data: subscription,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE SUBSCRIPTION STATUS
export const updateSubscriptionStatus = async (req, res) => {
  try {
    const subscription = await updateSubscriptionStatusService(
      req.params.id,
      req.body.status,
      req.superAdmin.id
    );

    return res.status(200).json({
      success: true,
      message: "Subscription status updated successfully.",
      data: subscription,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// EXTEND SUBSCRIPTION
export const extendSubscription = async (req, res) => {
  try {
    const subscription = await extendSubscriptionService(
      req.params.id,
      req.body.extensionDays,
      req.superAdmin.id
    );

    return res.status(200).json({
      success: true,
      message: "Subscription extended successfully.",
      data: subscription,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
