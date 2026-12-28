const assert = require("node:assert/strict");
const { test } = require("node:test");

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
