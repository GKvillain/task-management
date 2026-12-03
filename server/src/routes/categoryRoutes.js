import express from "express";

import authMiddleware from "../middlewares/authMiddleware.js";
import validate from "../middlewares/validateMiddleware.js";

import {
  getAllCategories,
  createCategory,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";

import {
  createCategorySchema,
  updateCategorySchema,
} from "../schemas/categorySchema.js";

const router = express.Router();

// Authentication
router.use(authMiddleware);

// Category CRUD
router.get("/", getAllCategories);
router.post("/", validate(createCategorySchema), createCategory);
router.get("/:id", getCategoryById);
router.put("/:id", validate(updateCategorySchema), updateCategory);
router.delete("/:id", deleteCategory);

export default router;
