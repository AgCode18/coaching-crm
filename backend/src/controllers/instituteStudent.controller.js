import {
  createInstituteStudentService,
  getInstituteStudentsService,
  getInstituteStudentByIdService,
  updateInstituteStudentService,
  updateInstituteStudentStatusService,
  deleteInstituteStudentService,
} from "../services/instituteStudent.service.js";

// --------------------------------------------------
// Create Student Admission
// --------------------------------------------------

export const createInstituteStudent = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const student = await createInstituteStudentService(
      instituteId,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "Student admitted successfully",
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Get All Students
// --------------------------------------------------

export const getInstituteStudents = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const result = await getInstituteStudentsService(
      instituteId,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: "Students fetched successfully",
      data: result.students,
      pagination: result.pagination,
      summary: result.summary,
      available: result.available ?? true,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Get Student By ID
// --------------------------------------------------

export const getInstituteStudentById = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const studentId = Number(req.params.id);

    if (
      !Number.isSafeInteger(studentId) ||
      studentId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const student = await getInstituteStudentByIdService(
      instituteId,
      studentId
    );

    return res.status(200).json({
      success: true,
      message: "Student details fetched successfully",
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Update Student
// --------------------------------------------------

export const updateInstituteStudent = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const studentId = Number(req.params.id);

    if (
      !Number.isSafeInteger(studentId) ||
      studentId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const student = await updateInstituteStudentService(
      instituteId,
      studentId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Student updated successfully",
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Update Student Status
// --------------------------------------------------

export const updateInstituteStudentStatus = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const studentId = Number(req.params.id);

    if (
      !Number.isSafeInteger(studentId) ||
      studentId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const student =
      await updateInstituteStudentStatusService(
        instituteId,
        studentId,
        req.body.status
      );

    return res.status(200).json({
      success: true,
      message: "Student status updated successfully",
      data: student,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// Delete Student
// --------------------------------------------------

export const deleteInstituteStudent = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const studentId = Number(req.params.id);

    if (
      !Number.isSafeInteger(studentId) ||
      studentId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const result = await deleteInstituteStudentService(
      instituteId,
      studentId
    );

    return res.status(200).json({
      success: true,
      message: "Student deleted successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};