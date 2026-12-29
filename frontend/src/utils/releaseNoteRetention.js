const RETENTION_PERIOD_MS = 7 * 24 * 60 * 60 * 1000;

function getPublishedDateValue(note) {
  const value = note?.PublishedDate;

  if (
    value === null ||
    value === undefined ||
    (typeof value === "string" && !value.trim())
  ) {
    return null;
  }

  const publishedDate = value instanceof Date
    ? new Date(value.getTime())
    : new Date(value);

  return Number.isNaN(publishedDate.getTime())
    ? null
    : publishedDate;
}

export function getDeleteLockReason(note, now = Date.now()) {
  const isPublished =
    Number(note?.IsPublished) === 1 ||
    note?.IsPublished === true;

  if (!isPublished) {
    return null;
  }

  const publishedDate = getPublishedDateValue(note);

  if (!publishedDate || publishedDate.getTime() > now) {
    return "published-date-unavailable";
  }

  return now - publishedDate.getTime() > RETENTION_PERIOD_MS
    ? "retention-period"
    : null;
}

export function isDeleteLocked(note) {
  return getDeleteLockReason(note) !== null;
}
