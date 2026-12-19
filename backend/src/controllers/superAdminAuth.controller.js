import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";

import {
  createSuperAdminSessionService,
  recordLoginAttemptService,
  checkLoginLockoutService,
} from "../services/superAdminSecurity.service.js";

const getJwtExpiryDate = (expiresIn) => {
  const match = String(expiresIn).match(/^(\d+)([smhd])$/);

  if (!match) {
    throw new Error(
      "JWT_EXPIRES_IN must use a valid format such as 15m, 2h, or 7d.",
    );
  }

  const amount = Number(match[1]);

  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return new Date(Date.now() + amount * multipliers[match[2]]);
};

// ============================================
// SUPER ADMIN LOGIN
// ============================================

export const loginSuperAdmin = async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const ipAddress = req.ip || null;
    const userAgent = req.get("user-agent") || null;

    // Check failed login attempts
    const lockout = await checkLoginLockoutService(email);

    // if (lockout.isBlocked) {
    //   return res.status(429).json({
    //     success: false,
    //     message: `Too many failed login attempts. Please try again after ${lockout.lockoutMinutes} minutes.`,
    //   });
    // }

    // Find Super Admin
    const admin = await prisma.superAdmin.findUnique({
      where: { email },
    });

    if (!admin || !admin.isActive) {
      await recordLoginAttemptService({
        email,
        ipAddress,
        userAgent,
        isSuccessful: false,
      });

      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
      await recordLoginAttemptService({
        email,
        ipAddress,
        userAgent,
        isSuccessful: false,
      });

      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Calculate session expiry
    const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
    const expiresAt = getJwtExpiryDate(expiresIn);

    // Create database session
    const session = await createSuperAdminSessionService({
      superAdminId: admin.id,
      ipAddress,
      userAgent,
      expiresAt,
    });

    // Generate JWT with session ID
    const token = jwt.sign(
      {
        type: "SUPER_ADMIN",
        sid: session.id,
      },
      process.env.JWT_SECRET,
      {
        subject: String(admin.id),
        expiresIn,
      },
    );

    // Update last login and record successful attempt
    await Promise.all([
      prisma.superAdmin.update({
        where: { id: admin.id },
        data: {
          lastLoginAt: new Date(),
        },
      }),

      recordLoginAttemptService({
        email,
        ipAddress,
        userAgent,
        isSuccessful: true,
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Super Admin login successful.",
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        isActive: admin.isActive,
        sessionId: session.id,
      },
    });
  } catch (error) {
    console.error("Super Admin login error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// ============================================
// GET SUPER ADMIN PROFILE
// ============================================

export const getSuperAdminProfile = async (req, res) => {
  try {
    const admin = await prisma.superAdmin.findUnique({
      where: { id: req.superAdmin.id },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: "Super Admin account not found or inactive.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully.",
      admin,
    });
  } catch (error) {
    console.error("Super Admin profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// ============================================
// SUPER ADMIN LOGOUT
// ============================================

export const logoutSuperAdmin = async (req, res) => {
  try {
    if (!req.sessionId || !req.superAdmin?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication session not found.",
      });
    }

    await prisma.superAdminSession.updateMany({
      where: {
        id: req.sessionId,
        superAdminId: req.superAdmin.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    return res.status(200).json({
      success: true,
      message: "Super Admin logged out successfully.",
    });
  } catch (error) {
    console.error("Super Admin logout error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to logout.",
    });
  }
};
