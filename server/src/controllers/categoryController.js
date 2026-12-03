import { prisma } from "../config/db.js";
import AppError from "../utils/AppError.js";

const getAllCategories = async (req, res) => {
  const userId = req.user.id;

  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";

  const categories = await prisma.category.findMany({
    where: {
      userId,
      ...(search && {
        OR: [
          {
            name: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            description: {
              contains: search,
              mode: "insensitive",
            },
          },
        ],
      }),
    },
    include: { tasks: true },
    orderBy: { createdAt: "desc" },
  });

  return res.status(200).json({
    success: true,
    count: categories.length,
    data: categories,
  });
};

const createCategory = async (req, res) => {
  const userId = req.user.id;
  const { name, description } = req.body;

  const category = await prisma.category.create({
    data: {
      name,
      description,
      userId,
    },
  });

  return res.status(201).json({
    success: true,
    message: "Category created successfully",
    data: category,
  });
};

const getCategoryById = async (req, res) => {
  const userId = req.user.id;
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid category ID", 400);
  }

  const category = await prisma.category.findFirst({
    where: { id, userId },
    include: { tasks: true },
  });

  if (!category) {
    throw new AppError("Category not found", 404);
  }

  return res.status(200).json({
    success: true,
    message: "Category retrieved successfully",
    data: category,
  });
};

const updateCategory = async (req, res) => {
  const userId = req.user.id;
  const id = Number(req.params.id);
  const { name, description } = req.body;

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid category ID", 400);
  }

  const existingCategory = await prisma.category.findFirst({
    where: { id, userId },
  });

  if (!existingCategory) {
    throw new AppError("Category not found", 404);
  }

  const updateData = {
    ...(name !== undefined && { name }),
    ...(description !== undefined && { description }),
  };

  if (Object.keys(updateData).length === 0) {
    throw new AppError("No fields provided for update", 400);
  }

  const category = await prisma.category.update({
    where: { id },
    data: updateData,
    include: { tasks: true },
  });

  return res.status(200).json({
    success: true,
    message: "Category updated successfully",
    data: category,
  });
};

const deleteCategory = async (req, res) => {
  const userId = req.user.id;
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid category ID", 400);
  }

  const existingCategory = await prisma.category.findFirst({
    where: { id, userId },
  });

  if (!existingCategory) {
    throw new AppError("Category not found", 404);
  }

  await prisma.category.delete({
    where: { id },
  });

  return res.status(200).json({
    success: true,
    message: "Category deleted successfully",
  });
};

export {
  getAllCategories,
  createCategory,
  getCategoryById,
  updateCategory,
  deleteCategory,
};
