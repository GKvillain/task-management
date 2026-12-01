import { prisma } from "../config/db.js";

// Get all activity logs
export const getAllActivityLogs = async (req, res) => {
  try {
    const userId = req.user.id;

    const logs = await prisma.activityLog.findMany({
      where: {
        task: {
          is: {
            userId,
          },
        },
      },
      include: {
        task: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    console.error("Get all activity logs error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve activity logs",
    });
  }
};

// Get activity logs by task
export const getActivityLogsByTask = async (req, res) => {
  try {
    const userId = req.user.id;
    const taskId = Number(req.params.taskId);

    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    const logs = await prisma.activityLog.findMany({
      where: {
        taskId,
        task: {
          is: {
            userId,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    console.error("Get activity logs by task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve task activity logs",
    });
  }
};
