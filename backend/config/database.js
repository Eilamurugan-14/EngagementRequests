require("dotenv").config();

const odbc = require("odbc");

const connectionString =
  `Driver={${process.env.DB_DRIVER}};` +
  `Server=${process.env.DB_SERVER};` +
  `Database=${process.env.DB_DATABASE};` +
  "Trusted_Connection=Yes;" +
  `TrustServerCertificate=${process.env.DB_TRUST_CERT};`;

const requestSchemaSql = `
  SET NOCOUNT ON;

  IF OBJECT_ID('dbo.Requests', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.Requests
    (
      Id NVARCHAR(20) NOT NULL
        CONSTRAINT PK_Requests PRIMARY KEY,
      EmployeeName NVARCHAR(100) NOT NULL,
      Department NVARCHAR(100) NOT NULL,
      Category NVARCHAR(100) NOT NULL,
      EventTitle NVARCHAR(255) NOT NULL,
      EventDate DATE NOT NULL,
      Venue NVARCHAR(255) NOT NULL,
      Headcount INT NOT NULL,
      Budget DECIMAL(18,2) NOT NULL,
      Description NVARCHAR(MAX) NULL,
      Quarter NVARCHAR(MAX) NOT NULL,
      Status NVARCHAR(100) NOT NULL
        CONSTRAINT DF_Requests_Status DEFAULT 'Pending Manager',
      ManagerComments NVARCHAR(MAX) NULL,
      GCCLeaderComments NVARCHAR(MAX) NULL,
      CreatedDate DATETIME NOT NULL,
      ManagerActionDate DATETIME NULL,
      GCCLeaderActionDate DATETIME NULL,
      IsDeleted BIT NOT NULL
        CONSTRAINT DF_Requests_IsDeleted DEFAULT (0)
    );
  END;

  IF COL_LENGTH('dbo.Requests', 'Id') IS NULL
    OR COL_LENGTH('dbo.Requests', 'EmployeeName') IS NULL
    OR COL_LENGTH('dbo.Requests', 'Department') IS NULL
    OR COL_LENGTH('dbo.Requests', 'Category') IS NULL
    OR COL_LENGTH('dbo.Requests', 'EventTitle') IS NULL
    OR COL_LENGTH('dbo.Requests', 'EventDate') IS NULL
    OR COL_LENGTH('dbo.Requests', 'Venue') IS NULL
    OR COL_LENGTH('dbo.Requests', 'Headcount') IS NULL
    OR COL_LENGTH('dbo.Requests', 'Budget') IS NULL
    OR COL_LENGTH('dbo.Requests', 'Description') IS NULL
    OR COL_LENGTH('dbo.Requests', 'Quarter') IS NULL
    OR COL_LENGTH('dbo.Requests', 'Status') IS NULL
    OR COL_LENGTH('dbo.Requests', 'ManagerComments') IS NULL
    OR COL_LENGTH('dbo.Requests', 'GCCLeaderComments') IS NULL
    OR COL_LENGTH('dbo.Requests', 'CreatedDate') IS NULL
    OR COL_LENGTH('dbo.Requests', 'ManagerActionDate') IS NULL
    OR COL_LENGTH('dbo.Requests', 'GCCLeaderActionDate') IS NULL
    OR COL_LENGTH('dbo.Requests', 'IsDeleted') IS NULL
  BEGIN
    ;THROW 50001, 'dbo.Requests does not match the required schema. Existing tables are not changed automatically. Review SQL Quries/0. Create_Requests_table.sql and SQL Quries/4. Soft_Delete.sql, or migrate existing data explicitly.', 1;
  END;

  IF OBJECT_ID('dbo.RequestIdSequence', 'SO') IS NULL
  BEGIN
    DECLARE @maxRequestId INT;
    DECLARE @nextRequestId INT;
    DECLARE @createSequenceSql NVARCHAR(MAX);

    SELECT @maxRequestId = ISNULL(
      MAX(TRY_CONVERT(INT, SUBSTRING(Id, 5, 16))),
      0
    )
    FROM dbo.Requests
    WHERE Id LIKE 'ENG-%';

    SET @nextRequestId = @maxRequestId + 1;
    SET @createSequenceSql =
      N'CREATE SEQUENCE dbo.RequestIdSequence AS INT START WITH ' +
      CONVERT(NVARCHAR(20), @nextRequestId) +
      N' INCREMENT BY 1;';

    EXEC sys.sp_executesql @createSequenceSql;
  END;

  DECLARE @maxExistingRequestId INT;
  DECLARE @sequenceCurrentValue BIGINT;
  DECLARE @sequenceStartValue BIGINT;

  SELECT @maxExistingRequestId = ISNULL(
    MAX(TRY_CONVERT(INT, SUBSTRING(Id, 5, 16))),
    0
  )
  FROM dbo.Requests
  WHERE Id LIKE 'ENG-%';

  SELECT
    @sequenceCurrentValue = CONVERT(BIGINT, current_value),
    @sequenceStartValue = CONVERT(BIGINT, start_value)
  FROM sys.sequences
  WHERE object_id = OBJECT_ID('dbo.RequestIdSequence');

  IF (
      @sequenceCurrentValue IS NULL
      AND @sequenceStartValue <= @maxExistingRequestId
    )
    OR (
      @sequenceCurrentValue IS NOT NULL
      AND @sequenceCurrentValue < @maxExistingRequestId
    )
  BEGIN
    ;THROW 50002, 'RequestIdSequence is behind existing ENG request IDs. Align the sequence using SQL Quries/1. Create_Sequence_ID.sql before starting the backend.', 1;
  END;

  IF OBJECT_ID('dbo.RequestAudit', 'U') IS NULL
  BEGIN
    CREATE TABLE dbo.RequestAudit
    (
      AuditId INT IDENTITY(1,1) NOT NULL
        CONSTRAINT PK_RequestAudit PRIMARY KEY,
      RequestId NVARCHAR(20) NOT NULL,
      OldStatus NVARCHAR(100) NOT NULL,
      NewStatus NVARCHAR(100) NOT NULL,
      Comments NVARCHAR(MAX) NULL,
      ActionBy NVARCHAR(100) NOT NULL,
      ActionDate DATETIME NOT NULL,
      ChangeType NVARCHAR(50) NOT NULL
        CONSTRAINT DF_RequestAudit_ChangeType DEFAULT 'Status',
      ChangesJson NVARCHAR(MAX) NULL
    );
  END;
  ELSE
  BEGIN
    IF COL_LENGTH('dbo.RequestAudit', 'ChangeType') IS NULL
    BEGIN
      ALTER TABLE dbo.RequestAudit
      ADD ChangeType NVARCHAR(50) NOT NULL
        CONSTRAINT DF_RequestAudit_ChangeType
        DEFAULT 'Status' WITH VALUES;
    END;

    IF COL_LENGTH('dbo.RequestAudit', 'ChangesJson') IS NULL
    BEGIN
      ALTER TABLE dbo.RequestAudit
      ADD ChangesJson NVARCHAR(MAX) NULL;
    END;
  END;

  IF COL_LENGTH('dbo.RequestAudit', 'AuditId') IS NULL
    OR COL_LENGTH('dbo.RequestAudit', 'RequestId') IS NULL
    OR COL_LENGTH('dbo.RequestAudit', 'OldStatus') IS NULL
    OR COL_LENGTH('dbo.RequestAudit', 'NewStatus') IS NULL
    OR COL_LENGTH('dbo.RequestAudit', 'Comments') IS NULL
    OR COL_LENGTH('dbo.RequestAudit', 'ActionBy') IS NULL
    OR COL_LENGTH('dbo.RequestAudit', 'ActionDate') IS NULL
    OR COL_LENGTH('dbo.RequestAudit', 'ChangeType') IS NULL
    OR COL_LENGTH('dbo.RequestAudit', 'ChangesJson') IS NULL
  BEGIN
    ;THROW 50003, 'dbo.RequestAudit does not match the required schema. Apply SQL Quries/2. Create_Audit_table.sql and SQL Quries/6. Extend_RequestAudit_ForRequestChanges.sql before starting the backend.', 1;
  END;
`;

function formatQuery(
  sql,
  parameters = []
) {
  let index = 0;

  return sql.replace(/\?/g, () => {
    const value = parameters[index++];

    if (
      value === null ||
      value === undefined
    ) {
      return "NULL";
    }

    if (typeof value === "number") {
      return value;
    }

    return `'${String(value).replace(
      /'/g,
      "''"
    )}'`;
  });
}

async function run(
  sql,
  parameters = []
) {
  const conn =
    await odbc.connect(
      connectionString
    );

  try {
    const query =
      formatQuery(
        sql,
        parameters
      );

    const result =
      await conn.query(query);

    return {
      changes:
        result.count || 0,
    };
  } finally {
    await conn.close();
  }
}

async function withTransaction(callback) {
  const conn = await odbc.connect(connectionString);
  let transactionStarted = false;

  try {
    await conn.beginTransaction();
    transactionStarted = true;

    const transaction = {
      run: async (sql, parameters = []) => {
        const result = await conn.query(
          formatQuery(sql, parameters)
        );

        return {
          changes: result.count || 0,
        };
      },
      all: async (sql, parameters = []) => {
        const result = await conn.query(
          formatQuery(sql, parameters)
        );

        return Array.isArray(result) ? result : [];
      },
      get: async (sql, parameters = []) => {
        const result = await conn.query(
          formatQuery(sql, parameters)
        );
        const rows = Array.isArray(result) ? result : [];
        return rows.length ? rows[0] : null;
      },
    };

    const result = await callback(transaction);
    await conn.commit();
    transactionStarted = false;
    return result;
  } catch (error) {
    if (transactionStarted) {
      try {
        await conn.rollback();
      } catch (rollbackError) {
        console.error(
          "Database transaction rollback failed:",
          rollbackError
        );
      }
    }

    throw error;
  } finally {
    await conn.close();
  }
}

async function all(
  sql,
  parameters = []
) {
  const conn =
    await odbc.connect(
      connectionString
    );

  try {

    const query =
      formatQuery(
        sql,
        parameters
      );

    const result =
      await conn.query(query);
    return Array.isArray(result)
      ? result
      : [];

  } catch (error) {

    console.error(error);

    throw error;

  } finally {

    await conn.close();

  }
}

async function get(
  sql,
  parameters = []
) {
  const rows = await all(
    sql,
    parameters
  );

  return rows.length
    ? rows[0]
    : null;
}

async function initializeDatabase() {
  let conn;

  try {
    conn =
      await odbc.connect(
        connectionString
      );

    console.log(
      "SQL Server database connected successfully"
    );

    await conn.query(requestSchemaSql);

    console.log(
      "Request and audit database schema verified"
    );
  } catch (error) {
    console.error(
      "SQL Server database initialization failed:",
      error
    );

    throw error;
  } finally {
    if (conn) {
      await conn.close();
    }
  }
}

module.exports = {
  all,
  get,
  run,
  withTransaction,
  initializeDatabase,
};