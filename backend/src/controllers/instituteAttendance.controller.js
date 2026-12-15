import {
  markInstituteAttendanceService,
  getInstituteBatchAttendanceService,
  getInstituteAttendanceHistoryService,
  updateInstituteAttendanceService,
  getInstituteAttendanceSummaryService,
} from "../services/instituteAttendance.service.js";

// MARK ATTENDANCE
export const markInstituteAttendance = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const userId = Number(req.user.id);

    const attendance = await markInstituteAttendanceService(
      instituteId,
      req.body,
      userId,
    );

    return res.status(201).json({
      success: true,
      message: "Attendance marked successfully",
      data: attendance,
    });
  } catch (error) {
    next(error);
  }
};

// GET BATCH ATTENDANCE BY DATE
export const getInstituteBatchAttendance = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const batchId = Number(req.params.batchId);
    const { date } = req.query;

    const attendance = await getInstituteBatchAttendanceService(
      instituteId,
      batchId,
      date,
    );

    return res.status(200).json({
      success: true,
      message: "Batch attendance fetched successfully",
      data: attendance,
    });
  } catch (error) {
    next(error);
  }
};

// GET ATTENDANCE HISTORY
export const getInstituteAttendanceHistory = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const result = await getInstituteAttendanceHistoryService(
      instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Attendance history fetched successfully",
      data: result.attendance,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE ATTENDANCE
export const updateInstituteAttendance = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const userId = Number(req.user.id);
    const attendanceId = Number(req.params.id);

    const attendance = await updateInstituteAttendanceService(
      instituteId,
      attendanceId,
      req.body,
      userId,
    );

    return res.status(200).json({
      success: true,
      message: "Attendance updated successfully",
      data: attendance,
    });
  } catch (error) {
    next(error);
  }
};

// GET ATTENDANCE SUMMARY
export const getInstituteAttendanceSummary = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const summary = await getInstituteAttendanceSummaryService(
      instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Attendance summary fetched successfully",
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};
