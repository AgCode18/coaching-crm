import {
  createInstituteExpenseCategoryService,
  getInstituteExpenseCategoriesService,
  updateInstituteExpenseCategoryService,
  createInstituteExpenseService,
  getInstituteExpensesService,
  getInstituteExpenseByIdService,
  updateInstituteExpenseService,
  deleteInstituteExpenseService,
  getInstituteExpenseSummaryService,
} from "../services/instituteExpense.service.js";

// --------------------------------------------------
// 1. Create Expense Category
// --------------------------------------------------

export const createInstituteExpenseCategory = async (req, res, next) => {
  try {
    const category = await createInstituteExpenseCategoryService(
      req.user.instituteId,
      req.body,
    );

    return res.status(201).json({
      success: true,
      message: "Expense category created successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 2. Get Expense Categories
// --------------------------------------------------

export const getInstituteExpenseCategories = async (req, res, next) => {
  try {
    const categories = await getInstituteExpenseCategoriesService(
      req.user.instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Expense categories fetched successfully",
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 3. Update Expense Category
// --------------------------------------------------

export const updateInstituteExpenseCategory = async (req, res, next) => {
  try {
    const categoryId = Number(req.params.id);

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense category ID",
      });
    }

    const category = await updateInstituteExpenseCategoryService(
      req.user.instituteId,
      categoryId,
      req.body,
    );

    return res.status(200).json({
      success: true,
      message: "Expense category updated successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 4. Create Expense
// --------------------------------------------------

export const createInstituteExpense = async (req, res, next) => {
  try {
    const expense = await createInstituteExpenseService(
      req.user.instituteId,
      req.body,
      req.user.id,
    );

    return res.status(201).json({
      success: true,
      message: "Expense created successfully",
      data: expense,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 5. Get All Expenses
// --------------------------------------------------

export const getInstituteExpenses = async (req, res, next) => {
  try {
    const result = await getInstituteExpensesService(
      req.user.instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Expenses fetched successfully",
      data: result.expenses,
      totalAmount: result.totalAmount,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 6. Get Expense Details
// --------------------------------------------------

export const getInstituteExpenseById = async (req, res, next) => {
  try {
    const expenseId = Number(req.params.id);

    if (!Number.isInteger(expenseId) || expenseId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID",
      });
    }

    const expense = await getInstituteExpenseByIdService(
      req.user.instituteId,
      expenseId,
    );

    return res.status(200).json({
      success: true,
      message: "Expense details fetched successfully",
      data: expense,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 7. Update Expense
// --------------------------------------------------

export const updateInstituteExpense = async (req, res, next) => {
  try {
    const expenseId = Number(req.params.id);

    if (!Number.isInteger(expenseId) || expenseId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID",
      });
    }

    const expense = await updateInstituteExpenseService(
      req.user.instituteId,
      expenseId,
      req.body,
      req.user.id,
    );

    return res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      data: expense,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 8. Delete Expense
// --------------------------------------------------

export const deleteInstituteExpense = async (req, res, next) => {
  try {
    const expenseId = Number(req.params.id);

    if (!Number.isInteger(expenseId) || expenseId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid expense ID",
      });
    }

    const result = await deleteInstituteExpenseService(
      req.user.instituteId,
      expenseId,
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// 9. Expense Summary
// --------------------------------------------------

export const getInstituteExpenseSummary = async (req, res, next) => {
  try {
    const summary = await getInstituteExpenseSummaryService(
      req.user.instituteId,
      req.query,
    );

    return res.status(200).json({
      success: true,
      message: "Expense summary fetched successfully",
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};
