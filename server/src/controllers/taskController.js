import { prisma } from "../config/db.js";
import AppError from "../utils/AppError.js";

const getAllTasks = async (req, res) => {
  const userId = req.user.id;

  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";

  const tasks = await prisma.task.findMany({
    where: {
      userId,

      ...(search && {
        OR: [
          {
            title: {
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
    search: search || null,
    data: tasks,
  });
};

const createTask = async (req, res) => {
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
      throw new AppError("Category not found", 404);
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

  return res.status(201).json({
    success: true,
    message: "Task created successfully",
    data: task,
  });
};

const getTaskById = async (req, res) => {
  const userId = req.user.id;
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid task ID", 400);
  }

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

  if (!task) {
    throw new AppError("Task not found", 404);
  }

  return res.status(200).json({
    success: true,
    message: "Task retrieved successfully",
    data: task,
  });
};

const updateTask = async (req, res) => {
  const userId = req.user.id;
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid task ID", 400);
  }

  const { title, description, status, priority, dueDate } = req.body;

  // 1. Find existing task and verify ownership
  const existingTask = await prisma.task.findFirst({
    where: {
      id,
      userId,
    },
  });

  if (!existingTask) {
    throw new AppError("Task not found", 404);
  }

  if (req.body.categoryId !== undefined && req.body.categoryId !== null) {
    const category = await prisma.category.findFirst({
      where: {
        id: req.body.categoryId,
        userId,
      },
    });

    if (!category) {
      throw new AppError("Category not found", 404);
    }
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

  if (Object.keys(updateData).length === 0) {
    throw new AppError("No fields provided for update", 400);
  }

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

  const statusChanged = status !== undefined && status !== existingTask.status;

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
};

const deleteTask = async (req, res) => {
  const userId = req.user.id;
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid task ID", 400);
  }

  // 1. Find task and verify ownership
  const existingTask = await prisma.task.findFirst({
    where: {
      id,
      userId,
    },
  });

  if (!existingTask) {
    throw new AppError("Task not found", 404);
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
};

export { getAllTasks, createTask, getTaskById, updateTask, deleteTask };
