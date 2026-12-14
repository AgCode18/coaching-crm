import {
  getSuperAdminProfileService,
  updateSuperAdminProfileService,
  changeSuperAdminPasswordService,
} from "../services/superAdminProfile.service.js";

const handleError = (res, error) => {
  console.error("Super Admin Profile Error:", error);

  const validationErrors = [
    "Please provide a valid email address.",
    "Password must be at least 12 bytes long.",
    "Password cannot exceed 72 bytes.",
    "Name must be between 2 and 100 characters.",
    "No profile changes provided.",
    "All password fields are required.",
    "New password and confirm password do not match.",
    "New password must be different from current password.",
    "Current password is incorrect.",
  ];

  if (validationErrors.includes(error.message)) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (error.message === "Super Admin account not found.") {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }

  if (error.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "This email address is already registered.",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Something went wrong while processing your profile.",
  });
};

// GET PROFILE
export const getSuperAdminProfile = async (req, res) => {
  try {
    const profile = await getSuperAdminProfileService(req.superAdmin.id);

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully.",
      data: profile,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE PROFILE
export const updateSuperAdminProfile = async (req, res) => {
  try {
    const profile = await updateSuperAdminProfileService(
      req.superAdmin.id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: profile,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// CHANGE PASSWORD
export const changeSuperAdminPassword = async (req, res) => {
  try {
    const result = await changeSuperAdminPasswordService(
      req.superAdmin.id,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
