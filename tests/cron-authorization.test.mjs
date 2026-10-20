import test from "node:test";
import assert from "node:assert/strict";
import { loadTypeScript } from "./load-typescript.mjs";

const TEST_SECRET = "123456789";

function loadRoute() {
  let calls = 0;
  const result = { found: 0, processed: 0, failed: 0 };
  const { GET } = loadTypeScript(
    "src/app/api/cron/recurring-transactions/route.ts",
    {
      "@/features/RecurringTransaction/service/processRecurringTransactions": {
        processRecurringTransactions: async () => {
          calls++;
          return result;
        },
      },
    },
  );
  return { GET, result, calls: () => calls };
}

function withSecret(t, value) {
  const original = process.env.CRON_SECRET;
  if (value === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = value;
  t.after(() => {
    if (original === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = original;
  });
}

function request(authorization) {
  return new Request("http://localhost/api/cron/recurring-transactions", {
    headers: authorization ? { Authorization: authorization } : {},
  });
}

test("cron accepts Bearer 123456789 when the server uses the same test code", async (t) => {
  withSecret(t, TEST_SECRET);
  const route = loadRoute();
  const response = await route.GET(request(`Bearer ${TEST_SECRET}`));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), route.result);
  assert.equal(route.calls(), 1);
});

test("cron uses the updated secret and rejects the old value without a code change", async (t) => {
  withSecret(t, TEST_SECRET);
  const route = loadRoute();
  assert.equal((await route.GET(request(`Bearer ${TEST_SECRET}`))).status, 200);

  process.env.CRON_SECRET = "nuevo-valor-solo-para-pruebas";
  assert.equal((await route.GET(request(`Bearer ${TEST_SECRET}`))).status, 401);
  assert.equal(
    (await route.GET(request("Bearer nuevo-valor-solo-para-pruebas"))).status,
    200,
  );
  assert.equal(route.calls(), 2);
});

test("cron rejects missing, incorrect and non-Bearer credentials without processing", async (t) => {
  withSecret(t, TEST_SECRET);
  const route = loadRoute();
  for (const authorization of [
    undefined,
    TEST_SECRET,
    "Bearer incorrecto",
    `Basic ${TEST_SECRET}`,
  ]) {
    const response = await route.GET(request(authorization));
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { message: "Unauthorized" });
  }
  assert.equal(route.calls(), 0);
});

test("a configured local test code cannot authorize a server with a different secret", async (t) => {
  withSecret(t, "otro-codigo-del-servidor");
  const route = loadRoute();
  const response = await route.GET(request(`Bearer ${TEST_SECRET}`));
  assert.equal(response.status, 401);
  assert.equal(route.calls(), 0);
});

test("cron fails closed when the server has no secret, even with the test header", async (t) => {
  withSecret(t, undefined);
  const route = loadRoute();
  const response = await route.GET(request(`Bearer ${TEST_SECRET}`));
  assert.equal(response.status, 401);
  assert.equal(route.calls(), 0);
  process.env.CRON_SECRET = "";
  assert.equal((await route.GET(request("Bearer"))).status, 401);
  assert.equal(route.calls(), 0);
});
