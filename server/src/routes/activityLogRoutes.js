import express from "express";

import {
  getAllActivityLogs,
  getActivityLogsByTask,
} from "../controllers/activityLogController.js";

import authenticate from "../middlewares/authMiddleware.js";

const router = express.Router();

router.use(authenticate);

router.get("/", getAllActivityLogs);
router.get("/task/:taskId", getActivityLogsByTask);

export default router;
