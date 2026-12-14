
import {
  createPlanService,
  getAllPlansService,
  getPlanByIdService,
  updatePlanService,
  updatePlanStatusService,
} from "../services/superAdminPlan.service.js";

const handleError = (res, error) => {
  console.error(error);

  if (error.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "A plan with this unique value already exists.",
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Plan not found.",
    });
  }

  const validationErrors = [
    "Plan name is required.",
    "Plan price is required.",
    "Plan price must be a valid non-negative number.",
    "Duration must be a positive number of days.",
    "Maximum students must be a positive number.",
    "Invalid plan status filter.",
    "Invalid plan ID.",
    "Plan not found.",
    "Plan name cannot be empty.",
    "No valid fields provided for update.",
    "isActive must be true or false.",
  ];

  if (validationErrors.includes(error.message)) {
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

// CREATE PLAN
export const createPlan = async (req, res) => {
  try {
    const plan = await createPlanService(req.body);

    return res.status(201).json({
      success: true,
      message: "Plan created successfully.",
      data: plan,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET ALL PLANS
export const getAllPlans = async (req, res) => {
  try {
    const result = await getAllPlansService(req.query);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// GET PLAN BY ID
export const getPlanById = async (req, res) => {
  try {
    const plan = await getPlanByIdService(req.params.id);

    return res.status(200).json({
      success: true,
      data: plan,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE PLAN
export const updatePlan = async (req, res) => {
  try {
    const plan = await updatePlanService(req.params.id, req.body);

    return res.status(200).json({
      success: true,
      message: "Plan updated successfully.",
      data: plan,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE PLAN STATUS
export const updatePlanStatus = async (req, res) => {
  try {
    const plan = await updatePlanStatusService(
      req.params.id,
      req.body.isActive
    );

    return res.status(200).json({
      success: true,
      message: "Plan status updated successfully.",
      data: plan,
    });
  } catch (error) {
    return handleError(res, error);
  }
};