import {
  createInstituteCourseService,
  getInstituteCoursesService,
  getInstituteCourseByIdService,
  updateInstituteCourseService,
  updateInstituteCourseStatusService,
} from "../services/instituteCourse.service.js";

// CREATE COURSE
export const createInstituteCourse = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const userId = Number(req.user.id);

    const course = await createInstituteCourseService(
      instituteId,
      req.body,
      userId
    );

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// GET ALL COURSES
export const getInstituteCourses = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const result = await getInstituteCoursesService(
      instituteId,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: "Courses fetched successfully",
      data: result.courses,
      pagination: result.pagination,
      available: true,
    });
  } catch (error) {
    next(error);
  }
};

// GET COURSE BY ID
export const getInstituteCourseById = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const courseId = Number(req.params.id);

    const course = await getInstituteCourseByIdService(
      instituteId,
      courseId
    );

    return res.status(200).json({
      success: true,
      message: "Course details fetched successfully",
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE COURSE
export const updateInstituteCourse = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const courseId = Number(req.params.id);

    const course = await updateInstituteCourseService(
      instituteId,
      courseId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Course updated successfully",
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE COURSE STATUS
export const updateInstituteCourseStatus = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const courseId = Number(req.params.id);

    const { isActive } = req.body;

    const course = await updateInstituteCourseStatusService(
      instituteId,
      courseId,
      isActive
    );

    return res.status(200).json({
      success: true,
      message: `Course ${isActive ? "activated" : "deactivated"
        } successfully`,
      data: course,
    });
  } catch (error) {
    next(error);
  }
};