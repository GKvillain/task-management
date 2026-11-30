import { prisma } from "../config/db.js";

const getAllTasks = async (req, res) => {
  try {
    const userId = req.user.id;

    const tasks = await prisma.task.findMany({
      where: {
        userId,
      },
      include: {
        category: true,
        activityLogs: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (err) {
    console.error("Get all tasks error:", err);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve tasks",
    });
  }
};

export { getAllTasks };
