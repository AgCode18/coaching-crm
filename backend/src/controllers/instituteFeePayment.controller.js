import {
  createInstituteFeePaymentService,
  getInstituteFeePaymentsService,
  getInstituteFeePaymentByIdService,
  getInstituteStudentPaymentHistoryService,
  getInstituteFeePaymentSummaryService,
  getInstituteFeePaymentReceiptService,
} from "../services/instituteFeePayment.service.js";

// --------------------------------------------------
// 1. Collect Fee Payment
// --------------------------------------------------

export const createInstituteFeePayment = async (req, res, next) => {
  try {
    const result = await createInstituteFeePaymentService(
      req.user.instituteId,
      req.body,
      req.user.id,
    );

    return res.status(201).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 2. Get All Fee Payments
// --------------------------------------------------

export const getInstituteFeePayments = async (req, res, next) => {
  try {
    const result = await getInstituteFeePaymentsService(
      req.user.instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Fee payments fetched successfully",
      data: result.payments,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 3. Get Payment Details
// --------------------------------------------------

export const getInstituteFeePaymentById = async (req, res, next) => {
  try {
    const paymentId = Number(req.params.id);

    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID",
      });
    }

    const payment = await getInstituteFeePaymentByIdService(
      req.user.instituteId,
      paymentId,
    );

    return res.status(200).json({
      success: true,
      message: "Payment details fetched successfully",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 4. Get Student Payment History
// --------------------------------------------------

export const getInstituteStudentPaymentHistory = async (req, res, next) => {
  try {
    const studentId = Number(req.params.studentId);

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const result = await getInstituteStudentPaymentHistoryService(
      req.user.instituteId,
      studentId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Student payment history fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 5. Payment Summary
// --------------------------------------------------

export const getInstituteFeePaymentSummary = async (req, res, next) => {
  try {
    const summary = await getInstituteFeePaymentSummaryService(
      req.user.instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Fee payment summary fetched successfully",
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 6. Get Payment Receipt
// --------------------------------------------------

export const getInstituteFeeReceipt = async (req, res, next) => {
  try {
    const paymentId = Number(req.params.id);

    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID",
      });
    }

    const receipt = await getInstituteFeePaymentReceiptService(
      req.user.instituteId,
      paymentId,
    );

    return res.status(200).json({
      success: true,
      message: "Payment receipt fetched successfully",
      data: receipt,
    });
  } catch (error) {
    next(error);
  }
};
