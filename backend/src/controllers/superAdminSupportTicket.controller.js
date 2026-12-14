
import {
  getAllSupportTicketsService,
  getSupportTicketByIdService,
  updateSupportTicketStatusService,
  updateSupportTicketPriorityService,
  assignSupportTicketService,
  addSupportTicketReplyService,
  getSupportTicketStatsService,
} from "../services/superAdminSupportTicket.service.js";

const handleError = (res, error) => {
  console.error("Super Admin Support Ticket Error:", error);

  const validationErrors = [
    "Invalid ID.",
    "Invalid ticket status.",
    "Invalid ticket priority.",
    "Reply message is required and cannot exceed 10000 characters.",
  ];

  if (
    validationErrors.includes(error.message) ||
    error.message.startsWith("Invalid")
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (
    error.message === "Support ticket not found." ||
    error.message === "Active Super Admin assignee not found."
  ) {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: "Something went wrong while processing support tickets.",
  });
};

// Get all tickets
export const getAllSupportTickets = async (req, res) => {
  try {
    const result = await getAllSupportTicketsService(req.query);

    return res.status(200).json({
      success: true,
      data: result.tickets,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Get ticket details
export const getSupportTicketById = async (req, res) => {
  try {
    const ticket = await getSupportTicketByIdService(req.params.id);

    return res.status(200).json({
      success: true,
      data: ticket,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Update status
export const updateSupportTicketStatus = async (req, res) => {
  try {
    const ticket = await updateSupportTicketStatusService(
      req.params.id,
      req.body.status,
      req.superAdmin.id
    );

    return res.status(200).json({
      success: true,
      message: "Ticket status updated successfully.",
      data: ticket,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Update priority
export const updateSupportTicketPriority = async (req, res) => {
  try {
    const ticket = await updateSupportTicketPriorityService(
      req.params.id,
      req.body.priority,
      req.superAdmin.id
    );

    return res.status(200).json({
      success: true,
      message: "Ticket priority updated successfully.",
      data: ticket,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Assign ticket
export const assignSupportTicket = async (req, res) => {
  try {
    const ticket = await assignSupportTicketService(
      req.params.id,
      req.body.assignedToId,
      req.superAdmin.id
    );

    return res.status(200).json({
      success: true,
      message: "Ticket assigned successfully.",
      data: ticket,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Add reply / internal note
export const addSupportTicketReply = async (req, res) => {
  try {
    const reply = await addSupportTicketReplyService(
      req.params.id,
      req.body,
      req.superAdmin.id
    );

    return res.status(201).json({
      success: true,
      message: req.body.isInternal
        ? "Internal note added successfully."
        : "Reply added successfully.",
      data: reply,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// Statistics
export const getSupportTicketStats = async (req, res) => {
  try {
    const stats = await getSupportTicketStatsService();

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
