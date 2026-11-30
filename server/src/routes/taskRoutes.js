import express from "express";
import authenticate from "../middleware/authMiddleware.js";
import { getAllTasks } from "../controllers/taskController.js";

const router = express.Router();

router.use(authenticate);

router.get("/", getAllTasks);

export default router;
