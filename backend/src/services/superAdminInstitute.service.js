
import crypto from "crypto";
import bcrypt from "bcryptjs";
import prisma from "../config/prisma.js";

const instituteTypes = [
  "COACHING",
  "TUITION",
  "COMPUTER_INSTITUTE",
  "OTHER",
];

const instituteStatuses = [
  "ACTIVE",
  "INACTIVE",
  "SUSPENDED",
];

const generateInstituteCode = () => {
  return `COACH-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
};

const generateSlug = (name) => {
  const baseSlug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${baseSlug}-${crypto.randomBytes(3).toString("hex")}`;
};

// CREATE INSTITUTE
export const createInstituteService = async (data, superAdminId) => {
  const {
    name,
    email,
    phone,
    address,
    city,
    state,
    instituteType,
    ownerName,
    ownerEmail,
  } = data;

  if (!name?.trim() || !ownerName?.trim() || !ownerEmail?.trim()) {
    throw new Error("Institute name, owner name and owner email are required.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail.trim())) {
    throw new Error("Please enter a valid owner email.");
  }

  if (instituteType && !instituteTypes.includes(instituteType)) {
    throw new Error("Invalid institute type.");
  }

  const normalizedOwnerEmail = ownerEmail.trim().toLowerCase();
  const normalizedEmail = email?.trim().toLowerCase() || null;

  const temporaryPassword = crypto.randomBytes(12).toString("base64url");
  const hashedPassword = await bcrypt.hash(temporaryPassword, 12);

  return prisma.$transaction(async (tx) => {
    const institute = await tx.institute.create({
      data: {
        name: name.trim(),
        instituteCode: generateInstituteCode(),
        slug: generateSlug(name),
        email: normalizedEmail,
        phone: phone?.trim() || null,
        address: address?.trim() || null,
        city: city?.trim() || null,
        state: state?.trim() || null,
        instituteType: instituteType || "COACHING",
        status: "ACTIVE",
      },
    });

    const owner = await tx.user.create({
      data: {
        instituteId: institute.id,
        name: ownerName.trim(),
        email: normalizedOwnerEmail,
        password: hashedPassword,
        role: "OWNER",
        isActive: true,
        mustChangePassword: false,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId,
        instituteId: institute.id,
        action: "INSTITUTE_CREATED",
        entityType: "Institute",
        entityId: institute.id,
        description: `Created institute: ${institute.name}`,
      },
    });

    return {
      institute,
      owner,
      temporaryPassword,
    };
  });
};

// GET ALL INSTITUTES
export const getAllInstitutesService = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const search = query.search?.trim();
  const status = query.status;

  const where = {};

  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
      { instituteCode: { contains: search } },
      { slug: { contains: search } },
    ];
  }

  if (status) {
    if (!instituteStatuses.includes(status)) {
      throw new Error("Invalid institute status.");
    }

    where.status = status;
  }

  const [institutes, total] = await prisma.$transaction([
    prisma.institute.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            users: true,
            subscriptions: true,
          },
        },
      },
    }),
    prisma.institute.count({ where }),
  ]);

  return {
    institutes,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// GET INSTITUTE BY ID
export const getInstituteByIdService = async (id) => {
  const institute = await prisma.institute.findUnique({
    where: { id: Number(id) },
    include: {
      users: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      },
      subscriptions: {
        include: {
          plan: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      },
      _count: {
        select: {
          users: true,
          subscriptions: true,
        },
      },
    },
  });

  if (!institute) {
    throw new Error("Institute not found.");
  }

  return institute;
};

// UPDATE INSTITUTE
export const updateInstituteService = async (id, data, superAdminId) => {
  const instituteId = Number(id);

  if (!Number.isInteger(instituteId) || instituteId <= 0) {
    throw new Error("Invalid institute ID.");
  }

  const allowedFields = [
    "name",
    "email",
    "phone",
    "address",
    "city",
    "state",
    "instituteType",
  ];

  const updateData = {};

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      updateData[field] =
        typeof data[field] === "string"
          ? data[field].trim() || null
          : data[field];
    }
  }

  if (updateData.name === null) {
    throw new Error("Institute name cannot be empty.");
  }

  if (
    updateData.instituteType &&
    !instituteTypes.includes(updateData.instituteType)
  ) {
    throw new Error("Invalid institute type.");
  }

  if (updateData.email) {
    updateData.email = updateData.email.toLowerCase();
  }

  const { newPassword } = data;
  let hashedPassword;
  if (newPassword !== undefined && newPassword !== "") {
    if (typeof newPassword !== "string" || !newPassword.trim() || newPassword.length < 8) {
      throw new Error("New password must be at least 8 characters and cannot be all spaces.");
    }
    if (Buffer.byteLength(newPassword, "utf8") > 72) {
      throw new Error("New password cannot exceed 72 bytes.");
    }
    hashedPassword = await bcrypt.hash(newPassword, 12);
  }

  return prisma.$transaction(async (tx) => {
    const institute = await tx.institute.update({
      where: { id: instituteId },
      data: updateData,
    });

    if (hashedPassword) {
      const { count } = await tx.user.updateMany({
        where: { instituteId, role: "OWNER" },
        data: { password: hashedPassword, mustChangePassword: false },
      });
      if (count !== 1) {
        throw new Error("Password reset requires exactly one institute owner.");
      }
    }

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId,
        instituteId,
        action: "INSTITUTE_UPDATED",
        entityType: "Institute",
        entityId: institute.id,
        description: hashedPassword
          ? `Updated institute and reset owner password: ${institute.name}`
          : `Updated institute: ${institute.name}`,
      },
    });

    return institute;
  });
};

// UPDATE INSTITUTE STATUS
export const updateInstituteStatusService = async (
  id,
  status,
  superAdminId
) => {
  const instituteId = Number(id);

  if (!Number.isInteger(instituteId) || instituteId <= 0) {
    throw new Error("Invalid institute ID.");
  }

  if (!instituteStatuses.includes(status)) {
    throw new Error("Invalid institute status.");
  }

  return prisma.$transaction(async (tx) => {
    const institute = await tx.institute.update({
      where: { id: instituteId },
      data: { status },
    });

    await tx.auditLog.create({
      data: {
        actorType: "SUPER_ADMIN",
        superAdminId,
        instituteId,
        action: "INSTITUTE_STATUS_UPDATED",
        entityType: "Institute",
        entityId: institute.id,
        description: `Changed institute status to ${status}`,
      },
    });

    return institute;
  });
};
