import {
  getInstituteSettingsService,
  updateInstituteSettingsService,
  resetInstituteSettingsService,
} from "../services/instituteSettings.service.js";

const handleError = (res, error) => {
  const message = error.message || "Something went wrong.";

  const statusCode = message.includes("not found")
    ? 404
    : message.includes("Invalid") ||
        message.includes("required") ||
        message.includes("must") ||
        message.includes("between") ||
        message.includes("No valid")
      ? 400
      : 500;

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

// GET institute settings
export const getInstituteSettings = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;

    const settings = await getInstituteSettingsService(instituteId);

    return res.status(200).json({
      success: true,
      message: "Institute settings fetched successfully.",
      data: settings,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE a specific settings section
export const updateInstituteSettings = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    const userId = req.user.id;
    const { section } = req.params;

    const settings = await updateInstituteSettingsService(
      instituteId,
      req.body,
      section,
      userId,
    );

    return res.status(200).json({
      success: true,
      message: `${section} settings updated successfully.`,
      data: settings,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// RESET a specific settings section
export const resetInstituteSettings = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    const userId = req.user.id;
    const { section } = req.params;

    const settings = await resetInstituteSettingsService(
      instituteId,
      section,
      userId,
    );

    return res.status(200).json({
      success: true,
      message: `${section} settings restored to defaults.`,
      data: settings,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
