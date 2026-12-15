import {
  getInstituteProfileDetailsService,
  updateInstituteProfileService,
} from "../services/instituteProfile.service.js";

// Get Institute Profile
export const getInstituteProfileDetails = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const profile = await getInstituteProfileDetailsService(instituteId);

    return res.status(200).json({
      success: true,
      message: "Institute profile fetched successfully",
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

// Update Institute Profile
export const updateInstituteProfile = async (req, res, next) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const userId = Number(req.user.id);

    const profile = await updateInstituteProfileService(
      instituteId,
      req.body,
      userId,
    );

    return res.status(200).json({
      success: true,
      message: "Institute profile updated successfully",
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};
