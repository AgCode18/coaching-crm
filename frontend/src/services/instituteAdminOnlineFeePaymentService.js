import api from "@/lib/axios";

// Create Razorpay order
export const createAdminOnlineFeePaymentOrder = async (paymentData) => {
  try {
    const response = await api.post(
      "/institute/admin-online-fee-payment/order",
      {
        studentFeeId: Number(paymentData.studentFeeId),
        amount: Number(paymentData.amount),
      },
    );

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        success: false,
        message: "Unable to create online payment order.",
      }
    );
  }
};

// Verify Razorpay payment
export const verifyAdminOnlineFeePayment = async (paymentData) => {
  try {
    const response = await api.post(
      "/institute/admin-online-fee-payment/verify",
      {
        paymentRecordId: Number(paymentData.paymentRecordId),
        razorpay_order_id: paymentData.razorpay_order_id,
        razorpay_payment_id: paymentData.razorpay_payment_id,
        razorpay_signature: paymentData.razorpay_signature,
      },
    );

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        success: false,
        message: "Unable to verify online payment.",
      }
    );
  }
};

// Mark Razorpay payment as failed
export const markAdminOnlineFeePaymentFailed = async (paymentRecordId) => {
  try {
    const response = await api.post(
      "/institute/admin-online-fee-payment/failed",
      {
        paymentRecordId: Number(paymentRecordId),
      },
    );

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        success: false,
        message: "Unable to update payment status.",
      }
    );
  }
};

const instituteAdminOnlineFeePaymentService = {
  createAdminOnlineFeePaymentOrder,
  verifyAdminOnlineFeePayment,
  markAdminOnlineFeePaymentFailed,
};

export default instituteAdminOnlineFeePaymentService;
