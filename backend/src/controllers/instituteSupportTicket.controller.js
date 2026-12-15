import {
  createInstituteSupportTicketService,
  getInstituteSupportTicketsService,
  getInstituteSupportTicketByIdService,
  replyInstituteSupportTicketService,
  closeInstituteSupportTicketService,
  getInstituteSupportTicketStatsService,
} from "../services/instituteSupportTicket.service.js";

// Create support ticket
export const createInstituteSupportTicket = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    const userId = req.user.id;

    const ticket = await createInstituteSupportTicketService(
      instituteId,
      req.body,
      userId,
    );

    return res.status(201).json({
      success: true,
      message: "Support ticket created successfully",
      data: ticket,
    });
  } catch (error) {
    console.error("Create Support Ticket Error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to create support ticket",
    });
  }
};

// Get all support tickets
export const getInstituteSupportTickets = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;

    const result = await getInstituteSupportTicketsService(
      instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Support tickets fetched successfully",
      data: result.tickets,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Get Support Tickets Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch support tickets",
    });
  }
};

// Get ticket details
export const getInstituteSupportTicketById = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    const ticketId = Number(req.params.id);

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const ticket = await getInstituteSupportTicketByIdService(
      instituteId,
      ticketId,
    );

    return res.status(200).json({
      success: true,
      message: "Support ticket fetched successfully",
      data: ticket,
    });
  } catch (error) {
    console.error("Get Support Ticket Details Error:", error);

    return res
      .status(error.message === "Support ticket not found" ? 404 : 500)
      .json({
        success: false,
        message: error.message || "Failed to fetch support ticket",
      });
  }
};

// Reply to support ticket
export const replyInstituteSupportTicket = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    const userId = req.user.id;
    const ticketId = Number(req.params.id);
    const { message } = req.body;

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const result = await replyInstituteSupportTicketService(
      instituteId,
      ticketId,
      userId,
      message,
    );

    return res.status(201).json({
      success: true,
      message: "Reply added successfully",
      data: result,
    });
  } catch (error) {
    console.error("Reply Support Ticket Error:", error);

    const statusCode =
      error.message === "Support ticket not found"
        ? 404
        : error.message === "Cannot reply to a closed ticket"
          ? 400
          : 400;

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to add reply",
    });
  }
};

// Close support ticket
export const closeInstituteSupportTicket = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;
    const userId = req.user.id;
    const ticketId = Number(req.params.id);

    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const ticket = await closeInstituteSupportTicketService(
      instituteId,
      ticketId,
      userId,
    );

    return res.status(200).json({
      success: true,
      message: "Support ticket closed successfully",
      data: ticket,
    });
  } catch (error) {
    console.error("Close Support Ticket Error:", error);

    const statusCode = error.message === "Support ticket not found" ? 404 : 400;

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to close support ticket",
    });
  }
};

// Get support ticket statistics
export const getInstituteSupportTicketStats = async (req, res) => {
  try {
    const instituteId = req.user.instituteId;

    const stats = await getInstituteSupportTicketStatsService(instituteId);

    return res.status(200).json({
      success: true,
      message: "Support ticket statistics fetched successfully",
      data: stats,
    });
  } catch (error) {
    console.error("Support Ticket Stats Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch support ticket statistics",
    });
  }
};
