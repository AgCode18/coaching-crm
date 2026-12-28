import prisma from "../config/prisma.js";
import  ApiError  from "../lib/ApiError.js";

const PAYMENT_METHODS = ["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"];

const createPagination = (page, limit) => {
  const currentPage = Math.max(Number(page) || 1, 1);
  const perPage = Math.min(Math.max(Number(limit) || 10, 1), 100);

  return {
    page: currentPage,
    limit: perPage,
    skip: (currentPage - 1) * perPage,
  };
};

const validateExpenseData = (data) => {
  if (!data.title?.trim()) {
    throw ApiError.badRequest("Expense title is required");
  }

  if (!data.categoryId || !Number.isInteger(Number(data.categoryId))) {
    throw ApiError.badRequest("Valid expense category is required");
  }

  const amount = Number(data.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw ApiError.badRequest("Expense amount must be greater than zero");
  }

  if (!PAYMENT_METHODS.includes(data.paymentMethod)) {
    throw ApiError.badRequest("Invalid expense payment method");
  }

  if (data.expenseDate && Number.isNaN(new Date(data.expenseDate).getTime())) {
    throw ApiError.badRequest("Invalid expense date");
  }
};

const getExpenseCategory = async (instituteId, categoryId, db = prisma) => {
  const category = await db.expenseCategory.findFirst({
    where: {
      id: Number(categoryId),
      instituteId,
      isActive: true,
    },
  });

  if (!category) {
    throw ApiError.notFound("Expense category not found or inactive");
  }

  return category;
};

// --------------------------------------------------
// 1. Create Expense Category
// --------------------------------------------------

export const createInstituteExpenseCategoryService = async (
  instituteId,
  data,
) => {
  const name = data.name?.trim();

  if (!name) {
    throw ApiError.badRequest("Category name is required");
  }

  const existing = await prisma.expenseCategory.findFirst({
    where: {
      instituteId,
      name: {
        equals: name,
      },
    },
  });

  if (existing) {
    throw ApiError.conflict("Expense category already exists");
  }

  const category = await prisma.expenseCategory.create({
    data: {
      instituteId,
      name,
      description: data.description?.trim() || null,
      isActive: true,
    },
  });

  return category;
};

// --------------------------------------------------
// 2. Get Expense Categories
// --------------------------------------------------

export const getInstituteExpenseCategoriesService = async (
  instituteId,
  query = {},
) => {
  const where = {
    instituteId,
  };

  if (query.status === "active") {
    where.isActive = true;
  } else if (query.status === "inactive") {
    where.isActive = false;
  }

  if (query.search?.trim()) {
    where.name = {
      contains: query.search.trim(),
    };
  }

  return prisma.expenseCategory.findMany({
    where,
    include: {
      _count: {
        select: {
          expenses: true,
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });
};

// --------------------------------------------------
// 3. Update Expense Category
// --------------------------------------------------

export const updateInstituteExpenseCategoryService = async (
  instituteId,
  categoryId,
  data,
) => {
  const category = await prisma.expenseCategory.findFirst({
    where: {
      id: Number(categoryId),
      instituteId,
    },
  });

  if (!category) {
    throw ApiError.notFound("Expense category not found");
  }

  const updateData = {};

  if (data.name !== undefined) {
    const name = data.name.trim();

    if (!name) {
      throw ApiError.badRequest("Category name cannot be empty");
    }

    const duplicate = await prisma.expenseCategory.findFirst({
      where: {
        instituteId,
        name,
        NOT: {
          id: category.id,
        },
      },
    });

    if (duplicate) {
      throw ApiError.conflict("Category name already exists");
    }

    updateData.name = name;
  }

  if (data.description !== undefined) {
    updateData.description = data.description?.trim() || null;
  }

  if (data.isActive !== undefined) {
    if (typeof data.isActive !== "boolean") {
      throw ApiError.badRequest("isActive must be true or false");
    }

    updateData.isActive = data.isActive;
  }

  return prisma.expenseCategory.update({
    where: {
      id: category.id,
    },
    data: updateData,
  });
};

// --------------------------------------------------
// 4. Create Expense
// --------------------------------------------------

export const createInstituteExpenseService = async (
  instituteId,
  data,
  userId,
) => {
  validateExpenseData(data);

  const amount = Number(Number(data.amount).toFixed(2));

  const category = await getExpenseCategory(instituteId, data.categoryId);

  const expenseDate = data.expenseDate
    ? new Date(data.expenseDate)
    : new Date();

  const result = await prisma.$transaction(async (tx) => {
    const expense = await tx.expense.create({
      data: {
        instituteId,
        categoryId: category.id,
        title: data.title.trim(),
        description: data.description?.trim() || null,
        amount,
        paymentMethod: data.paymentMethod,
        expenseDate,
        referenceNumber: data.referenceNumber?.trim() || null,
        vendorName: data.vendorName?.trim() || null,
        notes: data.notes?.trim() || null,
        createdById: userId,
      },
      include: {
        category: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId,
        action: "EXPENSE_CREATED",
        entityType: "EXPENSE",
        entityId: expense.id,
        description: `Expense created: ${expense.title}, amount ₹${amount}`,
      },
    });

    return expense;
  });

  return result;
};

// --------------------------------------------------
// 5. Get Expenses
// --------------------------------------------------

export const getInstituteExpensesService = async (instituteId, query = {}) => {
  const { page, limit, skip } = createPagination(query.page, query.limit);

  const where = {
    instituteId,
  };

  if (query.categoryId) {
    where.categoryId = Number(query.categoryId);
  }

  if (query.paymentMethod && PAYMENT_METHODS.includes(query.paymentMethod)) {
    where.paymentMethod = query.paymentMethod;
  }

  if (query.dateFrom || query.dateTo) {
    where.expenseDate = {};

    if (query.dateFrom) {
      where.expenseDate.gte = new Date(query.dateFrom);
    }

    if (query.dateTo) {
      const endDate = new Date(query.dateTo);
      endDate.setHours(23, 59, 59, 999);
      where.expenseDate.lte = endDate;
    }
  }

  if (query.search?.trim()) {
    const search = query.search.trim();

    where.OR = [
      {
        title: {
          contains: search,
        },
      },
      {
        vendorName: {
          contains: search,
        },
      },
      {
        referenceNumber: {
          contains: search,
        },
      },
    ];
  }

  const [expenses, total, aggregate] = await prisma.$transaction([
    prisma.expense.findMany({
      where,
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        expenseDate: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.expense.count({ where }),

    prisma.expense.aggregate({
      where,
      _sum: {
        amount: true,
      },
    }),
  ]);

  return {
    expenses,
    totalAmount: Number(aggregate._sum.amount || 0),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// --------------------------------------------------
// 6. Get Expense By ID
// --------------------------------------------------

export const getInstituteExpenseByIdService = async (
  instituteId,
  expenseId,
) => {
  const expense = await prisma.expense.findFirst({
    where: {
      id: Number(expenseId),
      instituteId,
    },
    include: {
      category: true,
    },
  });

  if (!expense) {
    throw ApiError.notFound("Expense record not found");
  }

  return expense;
};

// --------------------------------------------------
// 7. Update Expense
// --------------------------------------------------

export const updateInstituteExpenseService = async (
  instituteId,
  expenseId,
  data,
  userId,
) => {
  const expense = await prisma.expense.findFirst({
    where: {
      id: Number(expenseId),
      instituteId,
    },
  });

  if (!expense) {
    throw ApiError.notFound("Expense record not found");
  }

  const updateData = {};

  if (data.title !== undefined) {
    if (!data.title.trim()) {
      throw ApiError.badRequest("Expense title cannot be empty");
    }

    updateData.title = data.title.trim();
  }

  if (data.categoryId !== undefined) {
    const category = await getExpenseCategory(instituteId, data.categoryId);

    updateData.categoryId = category.id;
  }

  if (data.amount !== undefined) {
    const amount = Number(data.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw ApiError.badRequest("Invalid expense amount");
    }

    updateData.amount = Number(amount.toFixed(2));
  }

  if (data.paymentMethod !== undefined) {
    if (!PAYMENT_METHODS.includes(data.paymentMethod)) {
      throw ApiError.badRequest("Invalid payment method");
    }

    updateData.paymentMethod = data.paymentMethod;
  }

  if (data.expenseDate !== undefined) {
    const date = new Date(data.expenseDate);

    if (Number.isNaN(date.getTime())) {
      throw ApiError.badRequest("Invalid expense date");
    }

    updateData.expenseDate = date;
  }

  for (const field of [
    "description",
    "referenceNumber",
    "vendorName",
    "notes",
  ]) {
    if (data[field] !== undefined) {
      updateData[field] = data[field]?.trim() || null;
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedExpense = await tx.expense.update({
      where: {
        id: expense.id,
      },
      data: updateData,
      include: {
        category: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId,
        action: "EXPENSE_UPDATED",
        entityType: "EXPENSE",
        entityId: expense.id,
        description: `Expense updated: ${updatedExpense.title}`,
      },
    });

    return updatedExpense;
  });

  return result;
};

// --------------------------------------------------
// 8. Delete Expense
// --------------------------------------------------

export const deleteInstituteExpenseService = async (instituteId, expenseId) => {
  const expense = await prisma.expense.findFirst({
    where: {
      id: Number(expenseId),
      instituteId,
    },
  });

  if (!expense) {
    throw ApiError.notFound("Expense record not found");
  }

  await prisma.$transaction(async (tx) => {
    await tx.expense.delete({
      where: {
        id: expense.id,
      },
    });

    await tx.auditLog.create({
      data: {
        actorType: "INSTITUTE_USER",
        instituteId,
        action: "EXPENSE_DELETED",
        entityType: "EXPENSE",
        entityId: expense.id,
        description: `Expense deleted: ${expense.title}`,
      },
    });
  });

  return {
    message: "Expense deleted successfully",
  };
};

// --------------------------------------------------
// 9. Expense Summary
// --------------------------------------------------

export const getInstituteExpenseSummaryService = async (
  instituteId,
  query = {},
) => {
  const where = {
    instituteId,
  };

  if (query.categoryId) {
    where.categoryId = Number(query.categoryId);
  }

  if (query.dateFrom || query.dateTo) {
    where.expenseDate = {};

    if (query.dateFrom) {
      where.expenseDate.gte = new Date(query.dateFrom);
    }

    if (query.dateTo) {
      const endDate = new Date(query.dateTo);
      endDate.setHours(23, 59, 59, 999);
      where.expenseDate.lte = endDate;
    }
  }

  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  const monthStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
  const nextMonth = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 1));

  const [overall, categoryWise, paymentMethodWise, todayTotal, monthTotal] = await Promise.all([
    prisma.expense.aggregate({
      where,
      _sum: {
        amount: true,
      },
      _count: {
        id: true,
      },
    }),

    prisma.expense.groupBy({
      by: ["categoryId"],
      where,
      _sum: {
        amount: true,
      },
      _count: {
        id: true,
      },
    }),

    prisma.expense.groupBy({
      by: ["paymentMethod"],
      where,
      _sum: {
        amount: true,
      },
      _count: {
        id: true,
      },
    }),
    prisma.expense.aggregate({
      where: { AND: [where, { expenseDate: { gte: today, lt: tomorrow } }] },
      _sum: { amount: true },
    }),
    prisma.expense.aggregate({
      where: { AND: [where, { expenseDate: { gte: monthStart, lt: nextMonth } }] },
      _sum: { amount: true },
    }),
  ]);

  const categoryIds = categoryWise.map((item) => item.categoryId);

  const categories = await prisma.expenseCategory.findMany({
    where: {
      instituteId,
      id: {
        in: categoryIds,
      },
    },
    select: {
      id: true,
      name: true,
    },
  });

  const categoryMap = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  return {
    totalExpense: Number(overall._sum.amount || 0),
    totalTransactions: overall._count.id,
    todayExpenses: Number(todayTotal._sum.amount || 0),
    monthlyExpenses: Number(monthTotal._sum.amount || 0),

    categoryWise: categoryWise.map((item) => ({
      categoryId: item.categoryId,
      categoryName: categoryMap.get(item.categoryId) || "Unknown",
      amount: Number(item._sum.amount || 0),
      transactions: item._count.id,
    })),

    paymentMethodWise: paymentMethodWise.map((item) => ({
      paymentMethod: item.paymentMethod,
      amount: Number(item._sum.amount || 0),
      transactions: item._count.id,
    })),
  };
};
