import {
  createInstituteStaffService,
  getInstituteStaffService,
  getInstituteStaffByIdService,
  updateInstituteStaffService,
  updateInstituteStaffStatusService,
} from "../services/instituteStaff.service.js";

// Create Staff
export const createInstituteStaff = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const result = await createInstituteStaffService(
      instituteId,
      req.body,
      req.user.id,
    );

    return res.status(201).json({
      success: true,
      message: "Staff member created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Get All Staff
export const getInstituteStaff = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const result = await getInstituteStaffService(instituteId, req.query);

    return res.status(200).json({
      success: true,
      message: "Staff fetched successfully",
      data: result.staff,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// Get Staff By ID
export const getInstituteStaffById = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const staffId = Number(req.params.id);

    if (!Number.isSafeInteger(staffId) || staffId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid staff ID",
      });
    }

    const staff = await getInstituteStaffByIdService(instituteId, staffId);

    return res.status(200).json({
      success: true,
      message: "Staff details fetched successfully",
      data: staff,
    });
  } catch (error) {
    next(error);
  }
};

// Update Staff
export const updateInstituteStaff = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const staffId = Number(req.params.id);

    if (!Number.isSafeInteger(staffId) || staffId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid staff ID",
      });
    }

    const staff = await updateInstituteStaffService(
      instituteId,
      staffId,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: "Staff updated successfully",
      data: staff,
    });
  } catch (error) {
    next(error);
  }
};

// Activate / Deactivate Staff
export const updateInstituteStaffStatus = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const staffId = Number(req.params.id);

    if (!Number.isSafeInteger(staffId) || staffId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid staff ID",
      });
    }

    const staff = await updateInstituteStaffStatusService(
      instituteId,
      staffId,
      req.body.isActive,
    );

    return res.status(200).json({
      success: true,
      message: `Staff ${staff.isActive ? "activated" : "deactivated"} successfully`,
      data: staff,
    });
  } catch (error) {
    next(error);
  }
};
