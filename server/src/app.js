import express from "express";
import cors from "cors";

import errorMiddleware from "./middlewares/errorMiddleware.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import activityLogRoutes from "./routes/activityLogRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());

// API Routes
app.use("/api/categories", categoryRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/activity-logs", activityLogRoutes);

app.use(errorMiddleware);

export default app;
