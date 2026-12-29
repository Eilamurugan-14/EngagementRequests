const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  buildRequestChanges,
} = require("../utils/requestAuditChanges");

function makeRequest() {
  return {
    Id: "ENG-001",
    EmployeeName: "Asha",
    Department: "Engineering",
    Category: "Workshop",
    EventTitle: "Team session",
    EventDate: new Date(2026, 9, 8),
    Venue: "Room 1",
    Headcount: 12,
    Budget: "1000.00",
    Description: "Before",
    Quarter: '["Q1"]',
    Status: "Pending Manager",
    ManagerComments: null,
    GCCLeaderComments: null,
    ManagerActionDate: null,
    GCCLeaderActionDate: null,
  };
}

function makeValues() {
  return {
    employee: "Asha",
    department: "Engineering",
    category: "Workshop",
    event: "Team session",
    eventDate: "2026-10-08",
    venue: "Room 1",
    headcount: 12,
    budget: 1000,
    description: "Before",
    quarter: '["Q1"]',
    status: "Pending Manager",
    managerComments: "",
    gccLeaderComments: "",
    managerActionDate: null,
    gccLeaderActionDate: null,
  };
}

async function updateWithMockDatabase(current, body) {
  const databasePath = require.resolve("../config/database");
  const controllerPath = require.resolve("../controllers/requestController");
  const originalDatabase = require(databasePath);
  const queries = [];
  let readCount = 0;

  const transaction = {
    run: async (sql, params) => {
      queries.push({ sql, params });
      return { count: 1 };
    },
    get: async () => {
      readCount += 1;
      return current;
    },
  };

  require.cache[databasePath].exports = {
    ...originalDatabase,
    withTransaction: async (callback) => callback(transaction),
  };
  delete require.cache[controllerPath];

  try {
    const { updateRequest } = require(controllerPath);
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

    await updateRequest(
      { params: { id: current.Id }, body },
      response
    );

    return { queries, response };
  } finally {
    require.cache[databasePath].exports = originalDatabase;
    delete require.cache[controllerPath];
  }
}

async function fetchRequestWithMockDatabase(row) {
  const databasePath = require.resolve("../config/database");
  const controllerPath = require.resolve("../controllers/requestController");
  const originalDatabase = require(databasePath);
  const queries = [];

  require.cache[databasePath].exports = {
    ...originalDatabase,
    get: async (sql, params) => {
      queries.push({ sql, params });
      return row;
    },
  };
  delete require.cache[controllerPath];

  try {
    const { getRequestById } = require(controllerPath);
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

    await getRequestById(
      { params: { id: "ENG-001" } },
      response
    );

    return { queries, response };
  } finally {
    require.cache[databasePath].exports = originalDatabase;
    delete require.cache[controllerPath];
  }
}

async function deleteRequestWithMockDatabase(current) {
  const databasePath = require.resolve("../config/database");
  const controllerPath = require.resolve("../controllers/requestController");
  const originalDatabase = require(databasePath);
  const queries = [];
  const transaction = {
    run: async (sql, params) => {
      queries.push({ sql, params });
      return { count: 1 };
    },
    get: async () => current,
  };

  require.cache[databasePath].exports = {
    ...originalDatabase,
    withTransaction: async (callback) => callback(transaction),
  };
  delete require.cache[controllerPath];

  try {
    const { deleteRequest } = require(controllerPath);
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

    await deleteRequest(
      { params: { id: "ENG-001" } },
      response
    );

    return { queries, response };
  } finally {
    require.cache[databasePath].exports = originalDatabase;
    delete require.cache[controllerPath];
  }
}

test("buildRequestChanges captures detail and comment edits", () => {
  const current = makeRequest();
  const values = {
    ...makeValues(),
    description: "After",
    managerComments: "Please review",
  };

  assert.deepEqual(buildRequestChanges(current, values), [
    {
      field: "Description",
      oldValue: "Before",
      newValue: "After",
    },
    {
      field: "Manager Comments",
      oldValue: "",
      newValue: "Please review",
    },
  ]);
});

test("buildRequestChanges ignores equivalent ODBC and form values", () => {
  assert.deepEqual(
    buildRequestChanges(makeRequest(), makeValues()),
    []
  );
});

test("a details-only update is audited in the same transaction", async () => {
  const { queries, response } = await updateWithMockDatabase(
    makeRequest(),
    { description: "After" }
  );
  const auditInsert = queries.find(({ sql }) =>
    sql.includes("INSERT INTO RequestAudit")
  );

  assert.equal(response.statusCode, 200);
  assert.ok(auditInsert);
  assert.equal(auditInsert.params[4], "User");
  assert.equal(auditInsert.params[6], "Request Update");
  assert.deepEqual(JSON.parse(auditInsert.params[7]), [
    {
      field: "Description",
      oldValue: "Before",
      newValue: "After",
    },
  ]);
});

test("a description-only update enforces the description length limit", async () => {
  const { queries, response } = await updateWithMockDatabase(
    makeRequest(),
    { description: "x".repeat(501) }
  );

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body.errors, [
    "Description cannot exceed 500 characters.",
  ]);
  assert.equal(queries.length, 0);
});

test("an update rejects empty statuses before writing", async () => {
  for (const status of ["", "   "]) {
    const { queries, response } = await updateWithMockDatabase(
      makeRequest(),
      { status }
    );

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.message, "Status must be a non-empty string.");
    assert.equal(queries.length, 0);
  }
});

test("a status transition keeps its existing audit type and actor", async () => {
  const { queries } = await updateWithMockDatabase(
    makeRequest(),
    {
      status: "Pending GCC Leader",
      managerComments: "Please review",
      actionDate: "2026-10-08",
    }
  );
  const auditInsert = queries.find(({ sql }) =>
    sql.includes("INSERT INTO RequestAudit")
  );

  assert.ok(auditInsert);
  assert.equal(auditInsert.params[1], "Pending Manager");
  assert.equal(auditInsert.params[2], "Pending GCC Leader");
  assert.equal(auditInsert.params[4], "Manager");
  assert.equal(auditInsert.params[6], "Status");
  const changes = JSON.parse(auditInsert.params[7]);
  assert.ok(changes.every((change) => change.field !== "Manager Action Date"));
});

test("an unchanged request does not create an audit entry", async () => {
  const { queries } = await updateWithMockDatabase(
    makeRequest(),
    {}
  );

  assert.equal(
    queries.some(({ sql }) => sql.includes("INSERT INTO RequestAudit")),
    false
  );
});

test("getRequestById returns the mapped active request", async () => {
  const { queries, response } = await fetchRequestWithMockDatabase(
    makeRequest()
  );

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.id, "ENG-001");
  assert.equal(response.body.employee, "Asha");
  assert.match(queries[0].sql, /IsDeleted\s*=\s*0/);
  assert.deepEqual(queries[0].params, ["ENG-001"]);
});

test("getRequestById returns 404 when the request is missing or deleted", async () => {
  const { response } = await fetchRequestWithMockDatabase(null);

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.body, {
    message: "Request not found",
  });
});

test("deleting a request records a deletion audit event in the transaction", async () => {
  const { queries, response } = await deleteRequestWithMockDatabase(
    makeRequest()
  );
  const deleteQuery = queries.find(({ sql }) =>
    sql.includes("SET IsDeleted = 1")
  );
  const auditInsert = queries.find(({ sql }) =>
    sql.includes("INSERT INTO RequestAudit")
  );

  assert.equal(response.statusCode, 200);
  assert.ok(deleteQuery);
  assert.ok(auditInsert);
  assert.deepEqual(deleteQuery.params, ["ENG-001"]);
  assert.equal(auditInsert.params[0], "ENG-001");
  assert.equal(auditInsert.params[1], "Pending Manager");
  assert.equal(auditInsert.params[2], "Pending Manager");
  assert.equal(auditInsert.params[4], "User");
  assert.equal(auditInsert.params[6], "Deleted");
});

test("deleting a missing or already deleted request returns 404 without writing", async () => {
  const { queries, response } = await deleteRequestWithMockDatabase(null);

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.body, {
    message: "Request not found",
  });
  assert.equal(queries.length, 0);
});
