import {
  createInstituteService,
  getAllInstitutesService,
  getInstituteByIdService,
  updateInstituteService,
  updateInstituteStatusService,
} from "../services/superAdminInstitute.service.js";

const handleError = (res, error) => {
  console.error(error);

  if (error.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "Institute already exists or unique field conflict.",
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Institute not found.",
    });
  }

  const validationMessages = [
    "Institute name, owner name and owner email are required.",
    "Please enter a valid owner email.",
    "Invalid institute type.",
    "Invalid institute status.",
    "Institute not found.",
    "Invalid institute ID.",
    "Institute name cannot be empty.",
    "New password must be at least 8 characters and cannot be all spaces.",
    "New password cannot exceed 72 bytes.",
    "Password reset requires exactly one institute owner.",
  ];

  if (validationMessages.includes(error.message)) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
};

// CREATE
export const createInstitute = async (req, res) => {
  try {
    const result = await createInstituteService(req.body, req.superAdmin.id);

    return res.status(201).json({
      success: true,
      message: "Institute created successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET ALL
export const getAllInstitutes = async (req, res) => {
  try {
    const result = await getAllInstitutesService(req.query);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET BY ID
export const getInstituteById = async (req, res) => {
  try {
    const result = await getInstituteByIdService(req.params.id);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE
export const updateInstitute = async (req, res) => {
  try {
    const result = await updateInstituteService(
      req.params.id,
      req.body,
      req.superAdmin.id,
    );

    return res.status(200).json({
      success: true,
      message: "Institute updated successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE STATUS
export const updateInstituteStatus = async (req, res) => {
  try {
    const result = await updateInstituteStatusService(
      req.params.id,
      req.body.status,
      req.superAdmin.id,
    );

    return res.status(200).json({
      success: true,
      message: "Institute status updated successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
