import api from "@/lib/axios";

// CREATE ONLINE FEE PAYMENT ORDER
export const createOnlineFeePaymentOrder = async (paymentData) => {
  try {
    const response = await api.post("/institute/online-fee-payment/order", {
      studentFeeId: Number(paymentData.studentFeeId),
      amount: Number(paymentData.amount),
    });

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

// VERIFY ONLINE FEE PAYMENT
export const verifyOnlineFeePayment = async (paymentData) => {
  try {
    const response = await api.post("/institute/online-fee-payment/verify", {
      paymentRecordId: Number(paymentData.paymentRecordId),
      razorpay_order_id: paymentData.razorpay_order_id,
      razorpay_payment_id: paymentData.razorpay_payment_id,
      razorpay_signature: paymentData.razorpay_signature,
    });

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        success: false,
        message: "Unable to verify online fee payment.",
      }
    );
  }
};

// MARK ONLINE FEE PAYMENT FAILED
export const markOnlineFeePaymentFailed = async (paymentData) => {
  try {
    const response = await api.post("/institute/online-fee-payment/failed", {
      paymentRecordId: Number(
        typeof paymentData === "object"
          ? paymentData.paymentRecordId
          : paymentData,
      ),
    });

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        success: false,
        message: "Unable to update payment failure status.",
      }
    );
  }
};

// DEFAULT EXPORT
const instituteOnlineFeePaymentService = {
  createOnlineFeePaymentOrder,
  verifyOnlineFeePayment,
  markOnlineFeePaymentFailed,
};

export default instituteOnlineFeePaymentService;
