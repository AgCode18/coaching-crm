import {
  instituteLoginService,
  getInstituteProfileService,
  changeInstitutePasswordService,
  instituteLogoutService,
} from "../services/instituteAuth.service.js";

// Institute Login
export const instituteLogin = async (req, res, next) => {
  try {
    const result = await instituteLoginService({
      email: req.body.email,
      password: req.body.password,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Get Logged-in User Profile
export const getInstituteProfile = async (req, res, next) => {
  try {
    const userId = Number(req.user.id);
    const instituteId = Number(req.user.instituteId);

    const profile = await getInstituteProfileService(userId, instituteId);

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

// Change Password
export const changeInstitutePassword = async (req, res, next) => {
  try {
    const userId = Number(req.user.id);
    const instituteId = Number(req.user.instituteId);

    const result = await changeInstitutePasswordService({
      userId,
      instituteId,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

// Institute Logout
export const instituteLogout = async (req, res, next) => {
  try {
    const result = await instituteLogoutService();

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};
