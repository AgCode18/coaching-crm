import crypto from "crypto";
import prisma from "../config/prisma.js";

const generateSlug = (name) => {
  const baseSlug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${baseSlug}-${crypto.randomBytes(3).toString("hex")}`;
};

const validatePlanData = (data) => {
  const { name, price, durationDays, maxStudents } = data;

  if (!name || !name.trim()) {
    throw new Error("Plan name is required.");
  }

  if (price === undefined || price === null || price === "") {
    throw new Error("Plan price is required.");
  }

  if (!Number.isFinite(Number(price)) || Number(price) < 0) {
    throw new Error("Plan price must be a valid non-negative number.");
  }

  if (
    durationDays === undefined ||
    !Number.isInteger(Number(durationDays)) ||
    Number(durationDays) <= 0
  ) {
    throw new Error("Duration must be a positive number of days.");
  }

  if (
    maxStudents === undefined ||
    !Number.isInteger(Number(maxStudents)) ||
    Number(maxStudents) <= 0
  ) {
    throw new Error("Maximum students must be a positive number.");
  }
};

// CREATE PLAN
export const createPlanService = async (data) => {
  validatePlanData(data);

  const { name, description, price, durationDays, maxStudents } = data;

  const plan = await prisma.plan.create({
    data: {
      name: name.trim(),
      slug: generateSlug(name),
      description: description?.trim() || null,
      price: Number(price),
      durationDays: Number(durationDays),
      maxStudents: Number(maxStudents),
      isActive: true,
    },
  });

  return plan;
};

// GET ALL PLANS
export const getAllPlansService = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const where = {};

  if (query.search?.trim()) {
    const search = query.search.trim();

    where.OR = [
      { name: { contains: search } },
      { slug: { contains: search } },
      { description: { contains: search } },
    ];
  }

  if (query.status === "active") {
    where.isActive = true;
  } else if (query.status === "inactive") {
    where.isActive = false;
  } else if (query.status && query.status !== "all") {
    throw new Error("Invalid plan status filter.");
  }

  const [plans, total] = await prisma.$transaction([
    prisma.plan.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            subscriptions: true,
          },
        },
      },
    }),
    prisma.plan.count({ where }),
  ]);

  return {
    plans,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// GET PLAN BY ID
export const getPlanByIdService = async (id) => {
  const planId = Number(id);

  if (!Number.isInteger(planId) || planId <= 0) {
    throw new Error("Invalid plan ID.");
  }

  const plan = await prisma.plan.findUnique({
    where: { id: planId },
    include: {
      _count: {
        select: {
          subscriptions: true,
        },
      },
    },
  });

  if (!plan) {
    throw new Error("Plan not found.");
  }

  return plan;
};

// UPDATE PLAN
export const updatePlanService = async (id, data) => {
  const planId = Number(id);

  if (!Number.isInteger(planId) || planId <= 0) {
    throw new Error("Invalid plan ID.");
  }

  const allowedFields = [
    "name",
    "description",
    "price",
    "durationDays",
    "maxStudents",
  ];

  const updateData = {};

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      updateData[field] = data[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new Error("No valid fields provided for update.");
  }

  if (updateData.name !== undefined) {
    if (typeof updateData.name !== "string" || !updateData.name.trim()) {
      throw new Error("Plan name cannot be empty.");
    }

    updateData.name = updateData.name.trim();
  }

  if (updateData.description !== undefined) {
    updateData.description =
      typeof updateData.description === "string"
        ? updateData.description.trim() || null
        : null;
  }

  if (updateData.price !== undefined) {
    if (
      updateData.price === "" ||
      !Number.isFinite(Number(updateData.price)) ||
      Number(updateData.price) < 0
    ) {
      throw new Error("Plan price must be a valid non-negative number.");
    }

    updateData.price = Number(updateData.price);
  }

  if (updateData.durationDays !== undefined) {
    if (
      !Number.isInteger(Number(updateData.durationDays)) ||
      Number(updateData.durationDays) <= 0
    ) {
      throw new Error("Duration must be a positive number of days.");
    }

    updateData.durationDays = Number(updateData.durationDays);
  }

  if (updateData.maxStudents !== undefined) {
    if (
      !Number.isInteger(Number(updateData.maxStudents)) ||
      Number(updateData.maxStudents) <= 0
    ) {
      throw new Error("Maximum students must be a positive number.");
    }

    updateData.maxStudents = Number(updateData.maxStudents);
  }

  return prisma.plan.update({
    where: { id: planId },
    data: updateData,
  });
};

// ACTIVATE / DEACTIVATE PLAN
export const updatePlanStatusService = async (id, isActive) => {
  const planId = Number(id);

  if (!Number.isInteger(planId) || planId <= 0) {
    throw new Error("Invalid plan ID.");
  }

  if (typeof isActive !== "boolean") {
    throw new Error("isActive must be true or false.");
  }

  return prisma.plan.update({
    where: { id: planId },
    data: { isActive },
  });
};
