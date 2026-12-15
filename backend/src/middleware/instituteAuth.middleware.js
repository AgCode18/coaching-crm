import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { ApiError } from "../lib/ApiError.js";

const instituteAuthMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw ApiError.unauthorized("Authentication token is required");
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      throw ApiError.unauthorized("Invalid authentication token");
    }

    let decoded;

    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      throw ApiError.unauthorized("Invalid or expired authentication token");
    }

    if (
      decoded.type !== "INSTITUTE_USER" ||
      !decoded.sub ||
      !decoded.instituteId
    ) {
      throw ApiError.unauthorized("Invalid institute authentication token");
    }

    const userId = Number(decoded.sub);
    const instituteId = Number(decoded.instituteId);

    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0 ||
      !Number.isSafeInteger(instituteId) ||
      instituteId <= 0
    ) {
      throw ApiError.unauthorized("Invalid authentication credentials");
    }

    const user = await prisma.user.findFirst({
      where: {
        id: userId,
        instituteId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        instituteId: true,
        isActive: true,
        mustChangePassword: true,
        institute: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
    });

    if (!user) {
      throw ApiError.unauthorized("User account not found or deactivated");
    }

    if (!user.institute || user.institute.id !== instituteId) {
      throw ApiError.forbidden("Invalid institute access");
    }

    if (user.institute.status !== "ACTIVE") {
      throw ApiError.forbidden(
        "Your institute account is not active. Please contact support.",
      );
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      instituteId: user.instituteId,
      mustChangePassword: user.mustChangePassword,
    };

    req.institute = user.institute;

    next();
  } catch (error) {
    next(error);
  }
};

export default instituteAuthMiddleware;
