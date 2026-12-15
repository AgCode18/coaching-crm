import {
  getInstituteOverallReportService,
  getInstituteStudentReportService,
  getInstituteAttendanceReportService,
  getInstituteFeeReportService,
  getInstituteExpenseReportService,
  getInstituteMonthlyFinancialReportService,
} from "../services/instituteReport.service.js";

// --------------------------------------------------
// 1. Overall Institute Report
// --------------------------------------------------

export const getInstituteOverallReport = async (req, res, next) => {
  try {
    const report = await getInstituteOverallReportService(
      req.user.instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Institute overall report fetched successfully",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 2. Student Report
// --------------------------------------------------

export const getInstituteStudentReport = async (req, res, next) => {
  try {
    const report = await getInstituteStudentReportService(
      req.user.instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Student report fetched successfully",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 3. Attendance Report
// --------------------------------------------------

export const getInstituteAttendanceReport = async (req, res, next) => {
  try {
    const report = await getInstituteAttendanceReportService(
      req.user.instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Attendance report fetched successfully",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 4. Fee Collection Report
// --------------------------------------------------

export const getInstituteFeeReport = async (req, res, next) => {
  try {
    const report = await getInstituteFeeReportService(
      req.user.instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Fee report fetched successfully",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 5. Expense Report
// --------------------------------------------------

export const getInstituteExpenseReport = async (req, res, next) => {
  try {
    const report = await getInstituteExpenseReportService(
      req.user.instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Expense report fetched successfully",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 6. Monthly Financial Report
// --------------------------------------------------

export const getInstituteMonthlyFinancialReport = async (req, res, next) => {
  try {
    const report = await getInstituteMonthlyFinancialReportService(
      req.user.instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Monthly financial report fetched successfully",
      data: report,
    });
  } catch (error) {
    next(error);
  }
};
