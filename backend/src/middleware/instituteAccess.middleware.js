import prisma from "../config/prisma.js";
import  ApiError  from "../lib/ApiError.js";

// Check institute subscription and access
export const checkInstituteSubscription = async (req, res, next) => {
  try {
    const instituteId = Number(req.user?.instituteId);

    if (!Number.isSafeInteger(instituteId) || instituteId <= 0) {
      throw ApiError.unauthorized("Invalid institute access");
    }

    const institute = await prisma.institute.findUnique({
      where: {
        id: instituteId,
      },
      select: {
        id: true,
        status: true,
        subscriptions: {
          orderBy: {
            endDate: "desc",
          },
          take: 1,
          select: {
            id: true,
            status: true,
            startDate: true,
            endDate: true,
            planId: true,
          },
        },
      },
    });

    if (!institute) {
      throw ApiError.notFound("Institute not found");
    }

    if (institute.status !== "ACTIVE") {
      throw ApiError.forbidden("Your institute account is not active");
    }

    const subscription = institute.subscriptions[0] || null;
    const now = new Date();

    const hasValidSubscription =
      subscription &&
      ["ACTIVE", "TRIAL"].includes(subscription.status) &&
      new Date(subscription.startDate) <= now &&
      new Date(subscription.endDate) >= now;

    req.instituteSubscription = subscription;
    req.hasValidSubscription = Boolean(hasValidSubscription);

    if (!hasValidSubscription) {
      return res.status(403).json({
        success: false,
        code: "SUBSCRIPTION_REQUIRED",
        message:
          "Your subscription has expired or is inactive. Please renew your subscription to continue.",
        data: {
          requiresRenewal: true,
          subscription: subscription
            ? {
                id: subscription.id,
                status: subscription.status,
                startDate: subscription.startDate,
                endDate: subscription.endDate,
              }
            : null,
        },
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

// Allow expired institutes to access only renewal-related APIs
export const allowRenewalAccess = async (req, res, next) => {
  try {
    const instituteId = Number(req.user?.instituteId);

    if (!Number.isSafeInteger(instituteId) || instituteId <= 0) {
      throw ApiError.unauthorized("Invalid institute access");
    }

    const institute = await prisma.institute.findUnique({
      where: {
        id: instituteId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!institute) {
      throw ApiError.notFound("Institute not found");
    }

    if (institute.status !== "ACTIVE") {
      throw ApiError.forbidden("Institute account is not active");
    }

    next();
  } catch (error) {
    next(error);
  }
};

// Role-based access control
export const authorizeInstituteRoles = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        throw ApiError.unauthorized("Authentication required");
      }

      if (!allowedRoles.includes(req.user.role)) {
        throw ApiError.forbidden(
          "You do not have permission to access this resource",
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};


// Require user to change temporary password
// TEMPORARILY DISABLED
// Enable this middleware later if forced password change is required.

/*
export const requirePasswordChange = (req, res, next) => {
  try {
    if (req.user?.mustChangePassword) {
      return res.status(403).json({
        success: false,
        code: "PASSWORD_CHANGE_REQUIRED",
        message: "Please change your temporary password before continuing.",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};
*/

// Temporary pass-through middleware
export const requirePasswordChange = (req, res, next) => {
  next();
};
