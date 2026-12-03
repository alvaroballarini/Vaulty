import prisma from "@/lib/prisma";
import argon2 from "argon2";
import { randomUUID } from "node:crypto";
import {
  buildDemoData,
  demoAccounts,
  demoCategories,
  DEMO_DURATION_MS,
} from "./defaultData";

async function createUserDemo() {
  const emailTemporal = `temp-${randomUUID()}@example.com`;
  const hash = await argon2.hash(randomUUID());
  const now = new Date();
  const data = buildDemoData(now);

  // A failed seed rolls back the user and all its related records.
  return prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: emailTemporal,
        name: "Usuario demo",
        password: hash,
        isDemo: true,
        demoExpiresAt: new Date(now.getTime() + DEMO_DURATION_MS),
        categories: { create: Object.values(demoCategories) },
        accounts: { create: Object.values(demoAccounts) },
      },
      include: { accounts: true, categories: true },
    });
    const { accounts, categories, ...user } = created;

    const accountId = (key: keyof typeof demoAccounts) => {
      const account = accounts.find(
        (item) => item.name === demoAccounts[key].name,
      );
      if (!account) throw new Error(`Falta la cuenta de demo: ${key}`);
      return account.id;
    };
    const categoryId = (key: keyof typeof demoCategories) => {
      const category = categories.find(
        (item) => item.name === demoCategories[key].name,
      );
      if (!category) throw new Error(`Falta la categoría de demo: ${key}`);
      return category.id;
    };
    await tx.transaction.createMany({
      data: data.transactions.map(
        ({ accountKey, categoryKey, ...movement }) => ({
          ...movement,
          userId: user.id,
          accountId: accountId(accountKey),
          categoryId: categoryId(categoryKey),
        }),
      ),
    });
    await tx.budget.createMany({
      data: data.budgets.map(({ categoryKey, ...budget }) => ({
        ...budget,
        userId: user.id,
        categoryId: categoryId(categoryKey),
      })),
    });
    await tx.recurringTransaction.createMany({
      data: data.schedules.map(
        ({ accountKey, categoryKey, amount, ...schedule }) => ({
          ...schedule,
          expectedAmount: amount,
          userId: user.id,
          accountId: accountId(accountKey),
          categoryId: categoryId(categoryKey),
        }),
      ),
    });
    await tx.notification.createMany({
      data: data.notifications.map((notification) => ({
        ...notification,
        userId: user.id,
      })),
    });
    return user;
  });
}

export default createUserDemo;
