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

    if (categoryId !== undefined && categoryId !== null) {
      const category = await prisma.category.findFirst({
        where: {
          id: categoryId,
          userId,
        },
      });

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status,
        priority,

        dueDate: dueDate ? new Date(dueDate) : null,

        categoryId: categoryId ?? null,

        userId,

        activityLogs: {
          create: {
            action: "CREATED",
            details: "Task was created",
          },
        },
      },

      include: {
        category: true,
        activityLogs: true,
      },
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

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

    // 1. Find existing task and verify ownership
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

    // 2. Prepare update data
    const updateData = {
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(status !== undefined && { status }),
      ...(priority !== undefined && { priority }),
      ...(dueDate !== undefined && {
        dueDate: dueDate === null ? null : new Date(dueDate),
      }),
      ...(req.body.categoryId !== undefined && {
        categoryId: req.body.categoryId,
      }),
    };

    // 3. Detect changed fields
    const changedFields = [];

    for (const field of [
      "title",
      "description",
      "priority",
      "dueDate",
      "categoryId",
    ]) {
      if (updateData[field] === undefined) continue;

      const oldValue = existingTask[field];
      const newValue = updateData[field];

      const isDifferent =
        field === "dueDate"
          ? oldValue?.getTime() !== newValue?.getTime()
          : oldValue !== newValue;

      if (isDifferent) {
        changedFields.push(field);
      }
    }

    const statusChanged =
      status !== undefined && status !== existingTask.status;

    // 4. Update task and create logs in one transaction
    const task = await prisma.$transaction(async (tx) => {
      await tx.task.update({
        where: { id },
        data: updateData,
      });

      // Record normal task updates
      if (changedFields.length > 0) {
        await tx.activityLog.create({
          data: {
            taskId: id,
            action: "UPDATED",
            details: `Updated fields: ${changedFields.join(", ")}`,
          },
        });
      }

      // Record status changes separately
      if (statusChanged) {
        await tx.activityLog.create({
          data: {
            taskId: id,
            action: "STATUS_CHANGED",
            details: `Status changed from ${existingTask.status} to ${status}`,
          },
        });
      }

      return tx.task.findUnique({
        where: { id },
        include: {
          category: true,
          activityLogs: {
            orderBy: {
              createdAt: "desc",
            },
          },
        },
      });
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

    // 1. Find task and verify ownership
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

    // 2. Create deletion log and delete task
    await prisma.$transaction(async (tx) => {
      await tx.activityLog.create({
        data: {
          taskId: id,
          action: "DELETED",
          details: `Task "${existingTask.title}" was deleted`,
        },
      });

      await tx.task.delete({
        where: {
          id,
        },
      });
    });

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
