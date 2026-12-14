import {
  getAllPlatformSettingsService,
  getPlatformSettingsByCategoryService,
  updatePlatformSettingService,
  getPublicPlatformSettingsService,
  getMaintenanceModeService,
  updateMaintenanceModeService,
} from "../services/superAdminPlatformSetting.service.js";

const handleError = (res, error) => {
  console.error("Platform Settings Controller Error:", error);

  if (
    error.message.includes("Invalid") ||
    error.message.includes("required") ||
    error.message.includes("cannot exceed") ||
    error.message.includes("must be")
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (error.message === "Platform setting not found.") {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: "Something went wrong while processing platform settings.",
  });
};

// GET /api/super-admin/platform-settings
export const getAllPlatformSettings = async (req, res) => {
  try {
    const settings = await getAllPlatformSettingsService(req.query);

    return res.status(200).json({
      success: true,
      message: "Platform settings fetched successfully.",
      data: settings,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/super-admin/platform-settings/category/:category
export const getPlatformSettingsByCategory = async (req, res) => {
  try {
    const settings = await getPlatformSettingsByCategoryService(
      req.params.category,
    );

    return res.status(200).json({
      success: true,
      message: "Category settings fetched successfully.",
      data: settings,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// PATCH /api/super-admin/platform-settings/:key
export const updatePlatformSetting = async (req, res) => {
  try {
    const setting = await updatePlatformSettingService(
      req.params.key,
      req.body.value,
      req.superAdmin.id,
    );

    return res.status(200).json({
      success: true,
      message: "Platform setting updated successfully.",
      data: setting,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/super-admin/platform-settings/maintenance
export const getMaintenanceMode = async (req, res) => {
  try {
    const maintenance = await getMaintenanceModeService();

    return res.status(200).json({
      success: true,
      message: "Maintenance status fetched successfully.",
      data: maintenance,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// PATCH /api/super-admin/platform-settings/maintenance
export const updateMaintenanceMode = async (req, res) => {
  try {
    const { enabled, message } = req.body;

    const maintenance = await updateMaintenanceModeService(
      enabled,
      message,
      req.superAdmin.id,
    );

    return res.status(200).json({
      success: true,
      message: "Maintenance settings updated successfully.",
      data: maintenance,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/public/platform-settings
export const getPublicPlatformSettings = async (req, res) => {
  try {
    const settings = await getPublicPlatformSettingsService();

    return res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
