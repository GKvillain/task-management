import express from "express";

import {
  getAllTasks,
  createTask,
  getTaskById,
  updateTask,
  deleteTask,
} from "../controllers/taskController.js";

import authMiddleware from "../middlewares/authMiddleware.js";
import validate from "../middlewares/validateMiddleware.js";

import { createTaskSchema, updateTaskSchema } from "../schemas/taskSchema.js";

const router = express.Router();

// Authentication
router.use(authMiddleware);

// Task CRUD
router.get("/", getAllTasks);
router.post("/", validate(createTaskSchema), createTask);
router.get("/:id", getTaskById);
router.put("/:id", validate(updateTaskSchema), updateTask);
router.delete("/:id", deleteTask);

export default router;
