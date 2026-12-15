import {
  getInstituteCurrentSubscriptionService,
  getInstituteSubscriptionHistoryService,
  getInstituteRenewalEligibilityService,
} from "../services/instituteSubscription.service.js";

const handleError = (res, error) => {
  const message = error.message || "Something went wrong.";

  const statusCode = message.includes("not found")
    ? 404
    : message.includes("Invalid")
      ? 400
      : 500;

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

// GET current subscription
export const getCurrentSubscription = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;

    const result = await getInstituteCurrentSubscriptionService(instituteId);

    return res.status(200).json({
      success: true,
      message: "Current subscription fetched successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET subscription history
export const getSubscriptionHistory = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;

    const result = await getInstituteSubscriptionHistoryService(
      instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Subscription history fetched successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET renewal eligibility
export const getRenewalEligibility = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;

    const result = await getInstituteRenewalEligibilityService(instituteId);

    return res.status(200).json({
      success: true,
      message: "Renewal eligibility fetched successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
