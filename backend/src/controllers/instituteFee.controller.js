import {
  createInstituteFeeService,
  getInstituteFeesService,
  getInstituteFeeByIdService,
  updateInstituteFeeService,
  getInstituteStudentFeeHistoryService,
  getInstituteFeeSummaryService,
} from "../services/instituteFee.service.js";

// CREATE STUDENT FEE
export const createInstituteFee = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const userId = Number(req.user.id);

    const fee = await createInstituteFeeService(instituteId, req.body, userId);

    return res.status(201).json({
      success: true,
      message: "Student fee created successfully",
      data: fee,
    });
  } catch (error) {
    next(error);
  }
};

// GET ALL FEES
export const getInstituteFees = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const result = await getInstituteFeesService(instituteId, req.query);

    return res.status(200).json({
      success: true,
      message: "Fees fetched successfully",
      data: result.fees,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// GET FEE DETAILS
export const getInstituteFeeById = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const feeId = Number(req.params.id);

    const fee = await getInstituteFeeByIdService(instituteId, feeId);

    return res.status(200).json({
      success: true,
      message: "Fee details fetched successfully",
      data: fee,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE FEE
export const updateInstituteFee = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const feeId = Number(req.params.id);

    const fee = await updateInstituteFeeService(instituteId, feeId, req.body);

    return res.status(200).json({
      success: true,
      message: "Fee updated successfully",
      data: fee,
    });
  } catch (error) {
    next(error);
  }
};

// GET STUDENT FEE HISTORY
export const getInstituteStudentFeeHistory = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const studentId = Number(req.params.studentId);

    const result = await getInstituteStudentFeeHistoryService(
      instituteId,
      studentId,
    );

    return res.status(200).json({
      success: true,
      message: "Student fee history fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// GET FEE SUMMARY
export const getInstituteFeeSummary = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const summary = await getInstituteFeeSummaryService(instituteId);

    return res.status(200).json({
      success: true,
      message: "Fee summary fetched successfully",
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};
