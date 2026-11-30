import "dotenv/config";
import bcrypt from "bcryptjs";

import {
  PrismaClient,
  TaskStatus,
  TaskPriority,
  type Category,
} from "../src/generated/prisma/client.ts";

import { PrismaNeon } from "@prisma/adapter-neon";

const adapter = new PrismaNeon({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

type TaskSeed = {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  dueDate: Date;
};

async function main() {
  console.log("Starting database seeding...");

  // 1. Create or find development user
  const seedPassword = process.env.SEED_USER_PASSWORD;

  if (!seedPassword) {
    throw new Error("SEED_USER_PASSWORD is missing from .env");
  }

  const passwordHash = await bcrypt.hash(seedPassword, 12);

  const user = await prisma.user.upsert({
    where: {
      email: "test@example.com",
    },
    update: {},
    create: {
      name: "Test User",
      email: "test@example.com",
      passwordHash,
    },
  });

  console.log("User created!");

  // 2. Seed Categories
  const categoryData = [
    {
      name: "Work",
      description: "Work-related tasks and projects",
    },
    {
      name: "Personal",
      description: "Personal activities and errands",
    },
    {
      name: "Study",
      description: "Learning and educational tasks",
    },
    {
      name: "Health",
      description: "Health, fitness, and wellness",
    },
    {
      name: "Finance",
      description: "Financial planning and payments",
    },
  ];

  const categories: Record<string, Category> = {};

  for (const data of categoryData) {
    categories[data.name] = await prisma.category.upsert({
      where: {
        userId_name: {
          userId: user.id,
          name: data.name,
        },
      },
      update: {
        description: data.description,
      },
      create: {
        name: data.name,
        description: data.description,
        userId: user.id,
      },
    });
  }

  console.log("Categories created!");

  // 3. Seed Tasks
  const taskData: TaskSeed[] = [
    {
      title: "Complete project proposal",
      description: "Prepare and submit the project proposal.",
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.HIGH,
      category: "Work",
      dueDate: new Date("2026-12-01"),
    },
    {
      title: "Prepare weekly report",
      description: "Summarize weekly progress and achievements.",
      status: TaskStatus.PENDING,
      priority: TaskPriority.MEDIUM,
      category: "Work",
      dueDate: new Date("2026-12-03"),
    },
    {
      title: "Review backend architecture",
      description: "Review Express MVC and API structure.",
      status: TaskStatus.COMPLETED,
      priority: TaskPriority.HIGH,
      category: "Work",
      dueDate: new Date("2026-11-25"),
    },
    {
      title: "Read Clean Code",
      description: "Read chapters about meaningful names.",
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.MEDIUM,
      category: "Study",
      dueDate: new Date("2026-12-05"),
    },
    {
      title: "Practice SQL queries",
      description: "Practice JOIN, GROUP BY, and subqueries.",
      status: TaskStatus.PENDING,
      priority: TaskPriority.HIGH,
      category: "Study",
      dueDate: new Date("2026-12-02"),
    },
    {
      title: "Learn Prisma ORM",
      description: "Study Prisma relations and migrations.",
      status: TaskStatus.COMPLETED,
      priority: TaskPriority.MEDIUM,
      category: "Study",
      dueDate: new Date("2026-11-24"),
    },
    {
      title: "Go to the gym",
      description: "Complete a 45-minute workout.",
      status: TaskStatus.PENDING,
      priority: TaskPriority.LOW,
      category: "Health",
      dueDate: new Date("2026-11-28"),
    },
    {
      title: "Plan monthly budget",
      description: "Review income and monthly expenses.",
      status: TaskStatus.IN_PROGRESS,
      priority: TaskPriority.HIGH,
      category: "Finance",
      dueDate: new Date("2026-11-30"),
    },
    {
      title: "Buy groceries",
      description: "Purchase groceries for the week.",
      status: TaskStatus.COMPLETED,
      priority: TaskPriority.LOW,
      category: "Personal",
      dueDate: new Date("2026-11-25"),
    },
    {
      title: "Organize workspace",
      description: "Clean and organize the study desk.",
      status: TaskStatus.PENDING,
      priority: TaskPriority.LOW,
      category: "Personal",
      dueDate: new Date("2026-12-04"),
    },
  ];

  for (const data of taskData) {
    const category = categories[data.category];

    if (!category) {
      throw new Error(`Category not found: ${data.category}`);
    }

    const existingTask = await prisma.task.findFirst({
      where: {
        title: data.title,
        userId: user.id,
      },
    });

    if (existingTask) {
      await prisma.task.update({
        where: {
          id: existingTask.id,
        },
        data: {
          description: data.description,
          status: data.status,
          priority: data.priority,
          dueDate: data.dueDate,
          categoryId: category.id,
        },
      });

      continue;
    }

    await prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        status: data.status,
        priority: data.priority,
        dueDate: data.dueDate,
        userId: user.id,
        categoryId: category.id,

        activityLogs: {
          create: [
            {
              action: "CREATED",
              details: "Task was created.",
            },
            ...(data.status !== TaskStatus.PENDING
              ? [
                  {
                    action: "STATUS_CHANGED",
                    details: `Task status changed to ${data.status}.`,
                  },
                ]
              : []),
          ],
        },
      },
    });
  }

  console.log("Tasks and activity logs created!");
  console.log("Database seeding completed!");
  console.log(`Test account: ${user.email}`);
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
