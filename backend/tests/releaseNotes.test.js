const assert = require("node:assert/strict");
const { test } = require("node:test");
const { getDeleteLockReason } = require("../utils/releaseNoteRetention");

async function callTogglePublish(note) {
  const databasePath = require.resolve("../config/database");
  const controllerPath = require.resolve("../controllers/releaseNotesController");
  const originalDatabase = require(databasePath);
  const originalConsoleError = console.error;
  const updates = [];
  const loggedErrors = [];

  require.cache[databasePath].exports = {
    ...originalDatabase,
    get: async () => note,
    run: async (sql, params) => {
      updates.push({ sql, params });
      return { changes: 1 };
    },
  };
  delete require.cache[controllerPath];
  console.error = (...args) => loggedErrors.push(args);

  try {
    const { togglePublish } = require(controllerPath);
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

    await togglePublish({ params: { id: 12 } }, response);
    return { response, updates, loggedErrors };
  } finally {
    console.error = originalConsoleError;
    require.cache[databasePath].exports = originalDatabase;
    delete require.cache[controllerPath];
  }
}

async function callUpdateReleaseNote(changes) {
  const databasePath = require.resolve("../config/database");
  const controllerPath = require.resolve("../controllers/releaseNotesController");
  const originalDatabase = require(databasePath);
  const originalConsoleError = console.error;
  const updates = [];
  const loggedErrors = [];

  require.cache[databasePath].exports = {
    ...originalDatabase,
    run: async (sql, params) => {
      updates.push({ sql, params });
      return { changes };
    },
  };
  delete require.cache[controllerPath];
  console.error = (...args) => loggedErrors.push(args);

  try {
    const { updateReleaseNote } = require(controllerPath);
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

    await updateReleaseNote(
      {
        params: { id: 999 },
        body: {
          title: "Release",
          version: "1.0",
          summary: "Summary",
          contentJson: "[]",
        },
      },
      response
    );

    return { response, updates, loggedErrors };
  } finally {
    console.error = originalConsoleError;
    require.cache[databasePath].exports = originalDatabase;
    delete require.cache[controllerPath];
  }
}

async function callReleaseNotesQuery(handlerName, rows) {
  const databasePath = require.resolve("../config/database");
  const controllerPath = require.resolve("../controllers/releaseNotesController");
  const originalDatabase = require(databasePath);
  let query;

  require.cache[databasePath].exports = {
    ...originalDatabase,
    all: async (sql) => {
      query = sql;
      return rows;
    },
  };
  delete require.cache[controllerPath];

  try {
    const controller = require(controllerPath);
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

    await controller[handlerName]({}, response);
    return { query, response };
  } finally {
    require.cache[databasePath].exports = originalDatabase;
    delete require.cache[controllerPath];
  }
}

async function callDeleteReleaseNote(note) {
  const databasePath = require.resolve("../config/database");
  const controllerPath = require.resolve("../controllers/releaseNotesController");
  const originalDatabase = require(databasePath);
  const originalConsoleError = console.error;
  const queries = [];
  const deletes = [];

  require.cache[databasePath].exports = {
    ...originalDatabase,
    get: async (sql, params) => {
      queries.push({ sql, params });
      return note;
    },
    run: async (sql, params) => {
      deletes.push({ sql, params });
      return { changes: 1 };
    },
  };
  delete require.cache[controllerPath];
  console.error = () => {};

  try {
    const { deleteReleaseNote } = require(controllerPath);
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

    await deleteReleaseNote({ params: { id: 12 } }, response);
    return { queries, deletes, response };
  } finally {
    console.error = originalConsoleError;
    require.cache[databasePath].exports = originalDatabase;
    delete require.cache[controllerPath];
  }
}

test("publishing a missing release note returns 404 without updating", async () => {
  const { response, updates } = await callTogglePublish(null);

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.body, {
    message: "Release note not found",
  });
  assert.equal(updates.length, 0);
});

test("updating a missing release note returns 404", async () => {
  const { response, updates } = await callUpdateReleaseNote(0);

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.body, {
    message: "Release note not found",
  });
  assert.equal(updates.length, 1);
});

test("latest published note and published feed sort by publication date", async () => {
  const latest = {
    ReleaseNoteId: 7,
    PublishedDate: new Date("2026-12-29T10:00:00Z"),
  };
  const latestResult = await callReleaseNotesQuery(
    "getLatestPublishedReleaseNote",
    [latest]
  );
  const feedResult = await callReleaseNotesQuery(
    "getPublishedReleaseNotes",
    [latest]
  );

  assert.match(
    latestResult.query,
    /ORDER BY PublishedDate DESC,\s*ReleaseNoteId DESC/i
  );
  assert.equal(latestResult.response.body, latest);
  assert.match(
    feedResult.query,
    /ORDER BY PublishedDate DESC,\s*ReleaseNoteId DESC/i
  );
  assert.deepEqual(feedResult.response.body, [latest]);
});

test("published notes without a valid database timestamp cannot be deleted", async () => {
  for (const PublishedDate of [null, "not-a-date"]) {
    const { queries, deletes, response } = await callDeleteReleaseNote({
      IsPublished: 1,
      PublishedDate,
    });

    assert.equal(response.statusCode, 409);
    assert.match(response.body.message, /published date is missing or invalid/i);
    assert.match(queries[0].sql, /PublishedDate/i);
    assert.equal(deletes.length, 0);
  }
});

test("published notes older than seven days remain protected from deletion", async () => {
  const publishedDate = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
  const { deletes, response } = await callDeleteReleaseNote({
    IsPublished: 1,
    PublishedDate: publishedDate,
  });

  assert.equal(response.statusCode, 403);
  assert.equal(deletes.length, 0);
});

test("drafts can be deleted without a publication timestamp", async () => {
  const { deletes, response } = await callDeleteReleaseNote({
    IsPublished: 0,
    PublishedDate: null,
  });

  assert.equal(response.statusCode, 200);
  assert.equal(deletes.length, 1);
});

test("delete retention rejects future or invalid published dates", () => {
  const now = Date.now();

  assert.equal(
    getDeleteLockReason(
      { IsPublished: 1, PublishedDate: new Date(now + 1000) },
      now
    ),
    "published-date-unavailable"
  );
  assert.equal(
    getDeleteLockReason(
      { IsPublished: 1, PublishedDate: "invalid" },
      now
    ),
    "published-date-unavailable"
  );
});

test("delete retention only blocks notes strictly older than seven days", () => {
  const now = Date.now();
  const sevenDays = 7 * 24 * 60 * 60 * 1000;

  assert.equal(
    getDeleteLockReason(
      { IsPublished: 1, PublishedDate: new Date(now - sevenDays) },
      now
    ),
    null
  );
  assert.equal(
    getDeleteLockReason(
      { IsPublished: 1, PublishedDate: new Date(now - sevenDays - 1) },
      now
    ),
    "retention-period"
  );
});

test("publishing rejects malformed content without updating the note", async () => {
  const { response, updates, loggedErrors } = await callTogglePublish({
    IsPublished: 0,
    ContentJson: "{invalid",
  });

  assert.equal(response.statusCode, 409);
  assert.match(response.body.message, /content is invalid/i);
  assert.equal(updates.length, 0);
  assert.equal(loggedErrors.length, 1);
});

test("publishing rejects non-array content without updating the note", async () => {
  const { response, updates } = await callTogglePublish({
    IsPublished: 0,
    ContentJson: JSON.stringify({ type: "summary", content: "Keep me" }),
  });

  assert.equal(response.statusCode, 409);
  assert.match(response.body.message, /content is invalid/i);
  assert.equal(updates.length, 0);
});

test("publishing preserves valid content and appends the published date", async () => {
  const originalBlocks = [
    { type: "summary", content: "Keep me" },
  ];
  const { response, updates } = await callTogglePublish({
    IsPublished: 0,
    ContentJson: JSON.stringify(originalBlocks),
  });

  assert.equal(response.statusCode, 200);
  assert.equal(updates.length, 1);
  const publishedContent = JSON.parse(updates[0].params[0]);
  assert.equal(publishedContent[0].type, "publishedInfo");
  assert.deepEqual(
    publishedContent.filter((block) => block.type !== "publishedInfo"),
    originalBlocks
  );
});
