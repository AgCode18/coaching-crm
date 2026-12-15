import {
  getInstitutePaymentGatewayService,
  saveInstitutePaymentGatewayService,
  updateInstitutePaymentGatewayStatusService,
} from "../services/institutePaymentGateway.service.js";

// --------------------------------------------------
// 1. Get Payment Gateway Configuration
// --------------------------------------------------

export const getInstitutePaymentGateway = async (req, res, next) => {
  try {
    const gateway = await getInstitutePaymentGatewayService(
      req.user.instituteId,
    );

    return res.status(200).json({
      success: true,
      message: "Payment gateway configuration fetched successfully",
      data: gateway,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 2. Save / Update Payment Gateway Configuration
// --------------------------------------------------

export const saveInstitutePaymentGateway = async (req, res, next) => {
  try {
    const gateway = await saveInstitutePaymentGatewayService(
      req.user.instituteId,
      req.body,
      req.user.id,
    );

    return res.status(200).json({
      success: true,
      message: "Payment gateway configuration saved successfully",
      data: gateway,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 3. Activate / Deactivate Payment Gateway
// --------------------------------------------------

export const updateInstitutePaymentGatewayStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const gateway = await updateInstitutePaymentGatewayStatusService(
      req.user.instituteId,
      isActive,
    );

    return res.status(200).json({
      success: true,
      message: `Payment gateway ${
        isActive ? "activated" : "deactivated"
      } successfully`,
      data: gateway,
    });
  } catch (error) {
    next(error);
  }
};
