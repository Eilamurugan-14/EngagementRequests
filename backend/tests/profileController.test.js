const assert = require("node:assert/strict");
const { test } = require("node:test");

async function callSkillHandler(handlerName, proficiencyLevel) {
  const databasePath = require.resolve("../config/database");
  const controllerPath = require.resolve("../controllers/profileController");
  const originalDatabase = require(databasePath);
  const databaseCalls = [];

  require.cache[databasePath].exports = {
    ...originalDatabase,
    get: async (sql, params) => {
      databaseCalls.push({ type: "get", sql, params });
      return handlerName === "addEmployeeSkill"
        ? null
        : { EmployeeId: 42 };
    },
    run: async (sql, params) => {
      databaseCalls.push({ type: "run", sql, params });
      return { changes: 1 };
    },
  };
  delete require.cache[controllerPath];

  try {
    const { [handlerName]: handler } = require(controllerPath);
    const response = {
      statusCode: 200,
      body: undefined,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(value) {
        this.body = value;
        return this;
      },
    };
    const req = {
      params: { id: 17 },
      body: {
        employeeId: 42,
        skillId: 8,
        proficiencyLevel,
      },
    };

    await handler(req, response);
    return { response, databaseCalls };
  } finally {
    require.cache[databasePath].exports = originalDatabase;
    delete require.cache[controllerPath];
  }
}

test("skill handlers reject non-integer or out-of-range proficiency levels", async () => {
  for (const handlerName of ["addEmployeeSkill", "updateEmployeeSkill"]) {
    for (const proficiencyLevel of [0, 6, 2.5, "2.5", "not-a-number", true, ""]) {
      const { response, databaseCalls } = await callSkillHandler(
        handlerName,
        proficiencyLevel
      );

      assert.equal(response.statusCode, 400);
      assert.match(response.body.message, /between 1 and 5/);
      assert.equal(databaseCalls.length, 0);
    }
  }
});

test("skill handlers normalize numeric strings before database writes", async () => {
  const addResult = await callSkillHandler("addEmployeeSkill", "5");
  const updateResult = await callSkillHandler("updateEmployeeSkill", "1");

  assert.equal(addResult.response.statusCode, 201);
  assert.equal(
    addResult.databaseCalls.find(({ type }) => type === "run").params[2],
    5
  );
  assert.equal(updateResult.response.statusCode, 200);
  assert.equal(
    updateResult.databaseCalls.find(({ type }) => type === "run").params[0],
    1
  );
});
