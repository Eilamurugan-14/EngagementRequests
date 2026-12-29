import "../styles/RequestAuditHistory.css";

function getChanges(item) {
  if (!item.ChangesJson) return [];

  try {
    const changes = JSON.parse(item.ChangesJson);
    if (!Array.isArray(changes)) {
      throw new TypeError("Audit changes must be an array.");
    }
    return changes.filter(
      (change) =>
        change.field !== "Manager Action Date" &&
        change.field !== "GCC Leader Action Date"
    );
  } catch (error) {
    console.error("Unable to parse request audit changes:", error);
    return null;
  }
}

function displayValue(value) {
  return value === "" || value === null || value === undefined
    ? "(empty)"
    : String(value);
}

function RequestAuditHistory({ items, isLoading = false }) {
  return (
    <section
      className="audit-history-section"
      aria-labelledby="request-audit-history-title"
    >
      <h3 id="request-audit-history-title">Change History</h3>

      {isLoading ? (
        <p role="status">Loading change history...</p>
      ) : items.length === 0 ? (
        <p>No changes recorded yet.</p>
      ) : (
        items.map((item) => {
          const changes = getChanges(item);
          const hasCommentChange = changes?.some((change) =>
            change.field?.includes("Comments")
          );
          const changeType = item.ChangeType || "Status";

          return (
            <article className="audit-history-item" key={item.AuditId}>
              <div className="audit-history-heading">
                <strong>{item.ActionBy}</strong>
                <span>
                  {changeType === "Status"
                    ? "Status changed"
                    : changeType === "Deleted"
                    ? "Request deleted"
                    : "Request updated"}
                </span>
              </div>

              {item.OldStatus !== item.NewStatus && (
                <p className="audit-status-change">
                  <strong>Status:</strong>{" "}
                  {item.OldStatus} {"\u2192"} {item.NewStatus}
                </p>
              )}

              <time dateTime={item.ActionDate}>
                {new Date(item.ActionDate).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "medium",
                })}
              </time>

              {changes === null ? (
                <p className="audit-history-error">
                  Change details could not be displayed.
                </p>
              ) : (
                changes.length > 0 && (
                  <dl className="audit-change-list">
                    {changes.map((change) => (
                      <div className="audit-change" key={change.field}>
                        <dt>{change.field}</dt>
                        <dd>
                          {displayValue(change.oldValue)} {"\u2192"}{" "}
                          {displayValue(change.newValue)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )
              )}

              {item.Comments && !hasCommentChange && (
                <p className="audit-history-comment">
                  <strong>Approval comment:</strong> {item.Comments}
                </p>
              )}
            </article>
          );
        })
      )}
    </section>
  );
}

export default RequestAuditHistory;
