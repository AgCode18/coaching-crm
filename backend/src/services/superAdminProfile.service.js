import bcrypt from "bcryptjs";
import prisma from "../config/prisma.js";

const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!email || !emailRegex.test(email)) {
    throw new Error("Please provide a valid email address.");
  }
};

const validatePassword = (password) => {
  if (typeof password !== "string") {
    throw new Error("Password is required.");
  }

  const passwordBytes = Buffer.byteLength(password, "utf8");

  if (passwordBytes < 12) {
    throw new Error("Password must be at least 12 bytes long.");
  }

  if (passwordBytes > 72) {
    throw new Error("Password cannot exceed 72 bytes.");
  }
};

// Get Super Admin Profile
export const getSuperAdminProfileService = async (superAdminId) => {
  const admin = await prisma.superAdmin.findUnique({
    where: {
      id: Number(superAdminId),
    },
    select: {
      id: true,
      name: true,
      email: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!admin) {
    throw new Error("Super Admin account not found.");
  }

  return admin;
};

// Update Super Admin Profile
export const updateSuperAdminProfileService = async (superAdminId, data) => {
  const adminId = Number(superAdminId);

  const admin = await prisma.superAdmin.findUnique({
    where: { id: adminId },
  });

  if (!admin) {
    throw new Error("Super Admin account not found.");
  }

  const updateData = {};

  if (data.name !== undefined) {
    const name = String(data.name).trim();

    if (!name || name.length < 2 || name.length > 100) {
      throw new Error("Name must be between 2 and 100 characters.");
    }

    updateData.name = name;
  }

  if (data.email !== undefined) {
    const email = String(data.email).trim().toLowerCase();

    validateEmail(email);
    updateData.email = email;
  }

  if (Object.keys(updateData).length === 0) {
    throw new Error("No profile changes provided.");
  }

  const [updatedAdmin] = await prisma.$transaction([
    prisma.superAdmin.update({
      where: { id: adminId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }),

    prisma.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: adminId,
        action: "SUPER_ADMIN_PROFILE_UPDATED",
        entityType: "SuperAdmin",
        entityId: String(adminId),
        description: "Super Admin profile information was updated.",
      },
    }),
  ]);

  return updatedAdmin;
};

// Change Super Admin Password
export const changeSuperAdminPasswordService = async (superAdminId, data) => {
  const adminId = Number(superAdminId);

  const { currentPassword, newPassword, confirmPassword } = data;

  if (!currentPassword || !newPassword || !confirmPassword) {
    throw new Error("All password fields are required.");
  }

  if (newPassword !== confirmPassword) {
    throw new Error("New password and confirm password do not match.");
  }

  validatePassword(newPassword);

  if (currentPassword === newPassword) {
    throw new Error("New password must be different from current password.");
  }

  const admin = await prisma.superAdmin.findUnique({
    where: { id: adminId },
  });

  if (!admin) {
    throw new Error("Super Admin account not found.");
  }

  const isPasswordValid = await bcrypt.compare(currentPassword, admin.password);

  if (!isPasswordValid) {
    throw new Error("Current password is incorrect.");
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12);

  await prisma.$transaction([
    prisma.superAdmin.update({
      where: { id: adminId },
      data: {
        password: hashedPassword,
      },
    }),

    prisma.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId: adminId,
        action: "SUPER_ADMIN_PASSWORD_CHANGED",
        entityType: "SuperAdmin",
        entityId: String(adminId),
        description: "Super Admin password was changed.",
      },
    }),
  ]);

  return {
    message: "Password changed successfully.",
  };
};
