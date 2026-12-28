const { run } = require("../config/database");

async function logAudit({
  requestId,
  oldStatus,
  newStatus,
  comments,
  actionBy,
  changeType = "Status",
  changes = [],
}, execute = run) {
  await execute(
    `
    INSERT INTO RequestAudit
    (
      RequestId,
      OldStatus,
      NewStatus,
      Comments,
      ActionBy,
      ActionDate,
      ChangeType,
      ChangesJson
    )
    VALUES
    (
      ?, ?, ?, ?, ?, ?, ?, ?
    )
    `,
    [
      requestId,
      oldStatus,
      newStatus,
      comments || "",
      actionBy,
      new Date().toLocaleString("sv-SE", {
        timeZone: "Asia/Kolkata",
      }),
      changeType,
      changes.length ? JSON.stringify(changes) : null,
    ]
  );
}

module.exports = {
  logAudit,
};