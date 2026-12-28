const assert = require("node:assert/strict");
const { test } = require("node:test");
const odbc = require("odbc");
const { initializeDatabase } = require("../config/database");

test("initializeDatabase bootstraps and verifies the request API schema", async () => {
  const originalConnect = odbc.connect;
  const executedQueries = [];
  let wasClosed = false;

  odbc.connect = async () => ({
    query: async (sql) => {
      executedQueries.push(sql);
      return [];
    },
    close: async () => {
      wasClosed = true;
    },
  });

  try {
    await initializeDatabase();
  } finally {
    odbc.connect = originalConnect;
  }

  assert.equal(executedQueries.length, 1);
  const [sql] = executedQueries;

  assert.match(sql, /IF OBJECT_ID\('dbo\.Requests', 'U'\) IS NULL/);
  assert.match(sql, /EmployeeName NVARCHAR\(100\) NOT NULL/);
  assert.match(sql, /EventTitle NVARCHAR\(255\) NOT NULL/);
  assert.match(sql, /IsDeleted BIT NOT NULL/);
  assert.match(sql, /IF OBJECT_ID\('dbo\.RequestIdSequence', 'SO'\) IS NULL/);
  assert.match(sql, /MAX\(TRY_CONVERT\(INT, SUBSTRING\(Id, 5, 16\)\)\)/);
  assert.match(sql, /ChangesJson NVARCHAR\(MAX\) NULL/);
  assert.match(sql, /ALTER TABLE dbo\.RequestAudit\s+ADD ChangeType NVARCHAR\(50\) NOT NULL/);
  assert.match(sql, /DEFAULT 'Status' WITH VALUES/);
  assert.match(sql, /ALTER TABLE dbo\.RequestAudit\s+ADD ChangesJson NVARCHAR\(MAX\) NULL/);
  assert.match(sql, /COL_LENGTH\('dbo\.Requests', 'IsDeleted'\) IS NULL/);
  assert.match(sql, /COL_LENGTH\('dbo\.RequestAudit', 'ChangesJson'\) IS NULL/);
  assert.doesNotMatch(sql, /DROP\s+TABLE/i);
  assert.doesNotMatch(sql, /UPDATE\s+dbo\.Requests/i);
  assert.equal(wasClosed, true);
});
