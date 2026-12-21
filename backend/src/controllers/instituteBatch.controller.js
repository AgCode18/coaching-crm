import {
  createInstituteBatchService,
  getInstituteBatchesService,
  getInstituteBatchByIdService,
  updateInstituteBatchService,
  updateInstituteBatchStatusService,
} from "../services/instituteBatch.service.js";

/* ===================== CREATE BATCH ===================== */

export const createInstituteBatch = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const userId = Number(req.user.id);

    const batch = await createInstituteBatchService(
      instituteId,
      req.body,
      userId
    );

    return res.status(201).json({
      success: true,
      message: "Batch created successfully",
      data: batch,
    });
  } catch (error) {
    next(error);
  }
};

/* ===================== GET ALL BATCHES ===================== */

export const getInstituteBatches = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);

    const result = await getInstituteBatchesService(
      instituteId,
      req.query
    );

    return res.status(200).json({
      success: true,
      message: "Batches fetched successfully",
      data: result.batches,
      pagination: result.pagination,
      available: true,
    });
  } catch (error) {
    next(error);
  }
};

/* ===================== GET BATCH BY ID ===================== */

export const getInstituteBatchById = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const batchId = Number(req.params.id);

    const batch = await getInstituteBatchByIdService(
      instituteId,
      batchId
    );

    return res.status(200).json({
      success: true,
      message: "Batch details fetched successfully",
      data: batch,
    });
  } catch (error) {
    next(error);
  }
};

/* ===================== UPDATE BATCH ===================== */

export const updateInstituteBatch = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const batchId = Number(req.params.id);

    const batch = await updateInstituteBatchService(
      instituteId,
      batchId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Batch updated successfully",
      data: batch,
    });
  } catch (error) {
    next(error);
  }
};

/* ===================== UPDATE BATCH STATUS ===================== */

export const updateInstituteBatchStatus = async (
  req,
  res,
  next
) => {
  try {
    const instituteId = Number(req.user.instituteId);
    const batchId = Number(req.params.id);

    const { isActive } = req.body;

    const batch = await updateInstituteBatchStatusService(
      instituteId,
      batchId,
      isActive
    );

    return res.status(200).json({
      success: true,
      message: `Batch ${isActive ? "activated" : "deactivated"
        } successfully`,
      data: batch,
    });
  } catch (error) {
    next(error);
  }
};