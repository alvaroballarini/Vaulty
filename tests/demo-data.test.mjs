import test from "node:test";
import assert from "node:assert/strict";
import { formatInTimeZone } from "date-fns-tz";
import { loadTypeScript } from "./load-typescript.mjs";

const { buildDemoData, demoAccounts, demoCategories, DEMO_DURATION_MS } =
  loadTypeScript("src/features/demo/data/defaultData.ts");
const timezone = "America/Argentina/Buenos_Aires";

test("demo history covers six local months without future records, including month boundaries", () => {
  for (const value of [
    "2026-11-04T16:00:00Z",
    "2027-01-01T03:00:00Z",
    "2027-03-01T02:59:59Z",
    "2028-02-29T23:00:00Z",
    "2028-03-01T03:00:00Z",
  ]) {
    const now = new Date(value);
    const data = buildDemoData(now);
    assert.equal(data.transactions.length, 90);
    const months = new Set();
    const balances = {};
    for (const item of data.transactions) {
      assert.ok(item.date <= now);
      assert.ok(item.amount > 0);
      assert.ok(Number.isInteger(item.amount * 100));
      assert.ok(demoAccounts[item.accountKey]);
      assert.equal(item.type, demoCategories[item.categoryKey].type);
      months.add(formatInTimeZone(item.date, timezone, "yyyy-MM"));
      balances[item.accountKey] =
        (balances[item.accountKey] ?? 0) +
        (item.type === "INCOME" ? item.amount : -item.amount);
      assert.ok(balances[item.accountKey] >= 0);
    }
    assert.equal(months.size, 6);
    assert.ok(months.has(formatInTimeZone(now, timezone, "yyyy-MM")));
    assert.deepEqual(data, buildDemoData(now));
  }
});

test("demo budget states are backed by the seeded expenses in the current month", () => {
  for (const value of ["2026-11-01T03:00:00Z", "2026-11-30T22:00:00Z"]) {
    const now = new Date(value);
    const data = buildDemoData(now);
    const currentMonth = formatInTimeZone(now, timezone, "yyyy-MM");
    const percentages = data.budgets.map((budget) => {
      assert.equal(
        `${budget.year}-${String(budget.month).padStart(2, "0")}`,
        currentMonth,
      );
      const spent = data.transactions
        .filter(
          (item) =>
            item.type === "EXPENSE" &&
            item.categoryKey === budget.categoryKey &&
            formatInTimeZone(item.date, timezone, "yyyy-MM") === currentMonth,
        )
        .reduce((sum, item) => sum + item.amount, 0);
      return Math.round((spent / budget.amount) * 100);
    });
    assert.deepEqual(percentages, [90, 120, 40]);
  }
});

test("demo schedules stay beyond expiry and within the 14-day outlook across year changes", () => {
  const now = new Date("2026-12-31T23:30:00Z");
  const data = buildDemoData(now);
  for (const schedule of data.schedules) {
    assert.ok(schedule.nextRunAt.getTime() > now.getTime() + DEMO_DURATION_MS);
    assert.ok(schedule.nextRunAt.getTime() < now.getTime() + 14 * 86400000);
    assert.equal(
      schedule.dayOfMonth,
      Number(formatInTimeZone(schedule.nextRunAt, timezone, "dd")),
    );
    assert.equal(schedule.type, demoCategories[schedule.categoryKey].type);
  }
});

function loadCreator(failBudgets = false) {
  const writes = {};
  const createMany =
    (name) =>
    async ({ data }) => {
      if (name === "budget" && failBudgets) throw new Error("seed failure");
      writes[name] = data;
      return { count: data.length };
    };
  const tx = {
    user: {
      create: async ({ data }) => {
        writes.user = data;
        return {
          id: "demo-owner",
          isDemo: data.isDemo,
          demoExpiresAt: data.demoExpiresAt,
          accounts: data.accounts.create.map((item, index) => ({
            ...item,
            id: `account-${index}`,
          })),
          categories: data.categories.create.map((item, index) => ({
            ...item,
            id: `category-${index}`,
          })),
        };
      },
    },
    transaction: { createMany: createMany("transaction") },
    budget: { createMany: createMany("budget") },
    recurringTransaction: { createMany: createMany("schedule") },
    notification: { createMany: createMany("notification") },
  };
  const { default: create } = loadTypeScript(
    "src/features/demo/data/create.ts",
    {
      "@/lib/prisma": {
        default: { $transaction: async (callback) => callback(tx) },
      },
      argon2: { default: { hash: async () => "hashed-random-password" } },
    },
  );
  return { create, writes };
}

test("demo creation uses the transaction client and links all data to the newly created owner", async () => {
  const { create, writes } = loadCreator();
  const before = Date.now();
  const user = await create();
  assert.equal(user.id, "demo-owner");
  assert.equal(user.isDemo, true);
  assert.ok(user.demoExpiresAt.getTime() >= before + DEMO_DURATION_MS);
  assert.ok(user.demoExpiresAt.getTime() <= Date.now() + DEMO_DURATION_MS);
  assert.equal(writes.user.accounts.create.length, 3);
  assert.equal(writes.user.categories.create.length, 8);
  assert.equal(writes.transaction.length, 90);
  assert.equal(writes.budget.length, 3);
  assert.equal(writes.schedule.length, 3);
  assert.equal(writes.notification.length, 2);
  for (const key of ["transaction", "budget", "schedule", "notification"]) {
    assert.ok(writes[key].every((item) => item.userId === user.id));
  }
  for (const item of [...writes.transaction, ...writes.schedule]) {
    assert.match(item.accountId, /^account-[0-2]$/);
    assert.match(item.categoryId, /^category-[0-7]$/);
    assert.equal(item.accountKey, undefined);
    assert.equal(item.categoryKey, undefined);
  }
});

test("a seed failure escapes the transaction callback instead of reporting successful creation", async () => {
  const { create, writes } = loadCreator(true);
  await assert.rejects(create(), /seed failure/);
  assert.equal(writes.schedule, undefined);
  assert.equal(writes.notification, undefined);
});
