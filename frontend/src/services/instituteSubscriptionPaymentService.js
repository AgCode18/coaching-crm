import api from "@/lib/axios";

// Create subscription renewal order
export const createRenewalOrder = async (subscriptionId) => {
  try {
    const response = await api.post("/institute/subscription/payment/order", {
      subscriptionId,
    });

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "Unable to create renewal payment order.",
      }
    );
  }
};

// Verify Razorpay payment
export const verifyRenewalPayment = async (paymentData) => {
  try {
    const response = await api.post(
      "/institute/subscription/payment/verify",
      paymentData,
    );

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "Unable to verify renewal payment.",
      }
    );
  }
};

// Handle failed Razorpay payment
export const markRenewalPaymentFailed = async (paymentData) => {
  try {
    const response = await api.post(
      "/institute/subscription/payment/failed",
      paymentData,
    );

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "Unable to update failed payment.",
      }
    );
  }
};

const instituteSubscriptionPaymentService = {
  createRenewalOrder,
  verifyRenewalPayment,
  markRenewalPaymentFailed,
};

export default instituteSubscriptionPaymentService;
