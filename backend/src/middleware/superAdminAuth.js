import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { validateSuperAdminSessionService } from "../services/superAdminSecurity.service.js";

export const protectSuperAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization token required",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.type !== "SUPER_ADMIN" || !decoded.sub || !decoded.sid) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
    }

    const admin = await prisma.superAdmin.findUnique({
      where: { id: Number(decoded.sub) },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: "Super Admin account is inactive",
      });
    }

    const session = await validateSuperAdminSessionService(
      decoded.sid,
      admin.id,
    );

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session expired or revoked. Please log in again.",
      });
    }

    req.superAdmin = admin;
    req.sessionId = session.id;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};
