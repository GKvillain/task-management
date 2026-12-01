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

const createTask = async (req, res) => {
  try {
    const userId = req.user.id;

    const { title, description, status, priority, dueDate, categoryId } =
      req.body;

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status,
        priority,
        dueDate,
        categoryId:
          categoryId !== undefined && categoryId !== null
            ? Number(categoryId)
            : null,
        userId,

        // Create ActivityLog พร้อมกับ Task
        activityLogs: {
          create: {
            action: "CREATED",
            details: "Task was created",
          },
        },
      },

      // Include ข้อมูลที่ต้องการส่งกลับ
      include: {
        category: true,
        activityLogs: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: task,
    });
  } catch (err) {
    console.error("Create task error:");
    console.dir(err, { depth: 10 });

    return res.status(500).json({
      success: false,
      message: "Failed to create task",
    });
  }
};

const getTaskById = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = Number(req.params.id);

    const task = await prisma.task.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        category: true,
        activityLogs: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Task retrieved succesfully",
      data: task,
    });
  } catch (err) {
    console.error("Get task by id error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve task",
    });
  }
};

const updateTask = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = Number(req.params.id);
    const { title, description, status, priority, dueDate } = req.body;

    const existingTask = await prisma.task.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!existingTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const task = await prisma.task.update({
      where: {
        id,
      },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(status !== undefined && { status }),
        ...(priority !== undefined && { priority }),
        ...(dueDate !== undefined && { dueDate }),
      },
      include: {
        category: true,
        activityLogs: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Task updated successfully",
      data: task,
    });
  } catch (err) {
    console.error("Update task error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update task",
    });
  }
};

const deleteTask = async (req, res) => {
  try {
    const userId = req.user.id;
    const id = Number(req.params.id);

    const result = await prisma.task.deleteMany({
      where: {
        id,
        userId,
      },
    });

    if (result.count == 0) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (err) {
    console.error("Delete task error:", err);

    return res.status(500).json({
      success: false,
      message: "Failed to delete task",
    });
  }
};
export { getAllTasks, createTask, getTaskById, updateTask, deleteTask };
