
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import prisma from "../config/prisma.js";
import ApiError from "../lib/ApiError.js";

// Generate JWT token
const generateInstituteToken = (user) => {
  return jwt.sign(
    {
      type: "INSTITUTE_USER",
      instituteId: user.instituteId,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      subject: String(user.id),
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    },
  );
};

// Institute Login Service
export const instituteLoginService = async ({ email, password }) => {
  if (!email || !password) {
    throw ApiError.badRequest("Email and password are required");
  }

  const normalizedEmail = email.trim().toLowerCase();

  // Find all users with this email across institutes
  const users = await prisma.user.findMany({
    where: {
      email: normalizedEmail,
    },
    include: {
      institute: {
        include: {
          subscriptions: {
            where: {
              status: {
                in: ["ACTIVE", "TRIAL"],
              },
            },
            orderBy: {
              endDate: "desc",
            },
            take: 1,
            include: {
              plan: true,
            },
          },
        },
      },
    },
  });

  if (!users.length) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  // Match password with the correct institute user
  let user = null;

  for (const candidate of users) {
    const isPasswordValid = await bcrypt.compare(
      password,
      candidate.password,
    );

    if (isPasswordValid) {
      user = candidate;
      break;
    }
  }

  if (!user) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  // Check user status
  if (!user.isActive) {
    throw ApiError.forbidden("Your account has been deactivated");
  }

  // Check institute
  const institute = user.institute;

  if (!institute) {
    throw ApiError.forbidden("Institute account not found");
  }

  if (institute.status !== "ACTIVE") {
    throw ApiError.forbidden(
      `Your institute account is ${institute.status.toLowerCase()}. Please contact support.`,
    );
  }

  // Subscription validation
  const subscription = institute.subscriptions[0] || null;

  const currentDate = new Date();

  const hasValidSubscription =
    subscription &&
    new Date(subscription.startDate) <= currentDate &&
    new Date(subscription.endDate) >= currentDate;

  // Update last login
  await prisma.user.update({
    where: {
      id: user.id,
    },
    data: {
      lastLoginAt: new Date(),
    },
  });

  // Generate authentication token
  const token = generateInstituteToken(user);

  return {
    token,

    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      instituteId: user.instituteId,
      mustChangePassword: user.mustChangePassword,
    },

    institute: {
      id: institute.id,
      name: institute.name,
      instituteCode: institute.instituteCode,
      slug: institute.slug,
      status: institute.status,
    },

    subscription: subscription
      ? {
        id: subscription.id,
        status: subscription.status,
        startDate: subscription.startDate,
        endDate: subscription.endDate,
        plan: subscription.plan,
      }
      : null,

    access: {
      hasValidSubscription: Boolean(hasValidSubscription),
      requiresRenewal: !hasValidSubscription,
    },
  };
};

// Get Logged-in Institute User Profile

export const getInstituteProfileService = async (userId, instituteId) => {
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
      mustChangePassword: true,
      lastLoginAt: true,
      createdAt: true,

      institute: {
        select: {
          id: true,
          name: true,
          instituteCode: true,
          slug: true,
          email: true,
          phone: true,
          address: true,
          city: true,
          state: true,
          status: true,

          subscriptions: {
            where: {
              status: {
                in: ["ACTIVE", "TRIAL"],
              },
            },
            orderBy: {
              endDate: "desc",
            },
            take: 1,
            include: {
              plan: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw ApiError.notFound("Institute user not found");
  }

  const institute = user.institute;

  if (!institute || institute.status !== "ACTIVE") {
    throw ApiError.forbidden("Institute account is not active");
  }

  const subscription = institute.subscriptions[0] || null;
  const currentDate = new Date();

  const hasValidSubscription =
    subscription &&
    new Date(subscription.startDate) <= currentDate &&
    new Date(subscription.endDate) >= currentDate;

  // Remove subscriptions from the public institute object
  const {
    subscriptions,
    ...instituteData
  } = institute;

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      instituteId: user.instituteId,
      mustChangePassword: user.mustChangePassword,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    },

    institute: instituteData,

    subscription: subscription
      ? {
          id: subscription.id,
          status: subscription.status,
          startDate: subscription.startDate,
          endDate: subscription.endDate,
          plan: subscription.plan,
        }
      : null,

    access: {
      hasValidSubscription: Boolean(hasValidSubscription),
      requiresRenewal: !hasValidSubscription,
    },
  };
};


// Change Institute Password
export const changeInstitutePasswordService = async ({
  userId,
  instituteId,
  currentPassword,
  newPassword,
}) => {
  if (!currentPassword || !newPassword) {
    throw ApiError.badRequest(
      "Current password and new password are required",
    );
  }

  if (newPassword.length < 8) {
    throw ApiError.badRequest(
      "New password must be at least 8 characters long",
    );
  }

  if (newPassword.length > 72) {
    throw ApiError.badRequest(
      "New password cannot exceed 72 characters",
    );
  }

  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      instituteId,
      isActive: true,
    },
  });

  if (!user) {
    throw ApiError.notFound("Institute user not found");
  }

  const isPasswordValid = await bcrypt.compare(
    currentPassword,
    user.password,
  );

  if (!isPasswordValid) {
    throw ApiError.badRequest("Current password is incorrect");
  }

  const isSamePassword = await bcrypt.compare(
    newPassword,
    user.password,
  );

  if (isSamePassword) {
    throw ApiError.badRequest(
      "New password must be different from the current password",
    );
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: {
      id: user.id,
    },
    data: {
      password: hashedPassword,
      mustChangePassword: false,
    },
  });

  return {
    message: "Password changed successfully",
  };
};

// Institute Logout Service
export const instituteLogoutService = async () => {
  return {
    message: "Logged out successfully",
  };
};
