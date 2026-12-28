const fields = [
  ["Employee Name", "EmployeeName", "employee"],
  ["Department", "Department", "department"],
  ["Category", "Category", "category"],
  ["Event Title", "EventTitle", "event"],
  ["Event Date", "EventDate", "eventDate", "date"],
  ["Venue", "Venue", "venue"],
  ["Headcount", "Headcount", "headcount", "number"],
  ["Budget", "Budget", "budget", "number"],
  ["Description", "Description", "description"],
  ["Quarter", "Quarter", "quarter", "quarter"],
  ["Manager Comments", "ManagerComments", "managerComments"],
  ["GCC Leader Comments", "GCCLeaderComments", "gccLeaderComments"],
];

function parseQuarter(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [value];
  } catch {
    return [value];
  }
}

function formatDate(value) {
  if (!value) return "";

  if (value instanceof Date && !Number.isNaN(value.valueOf())) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  return String(value).slice(0, 10);
}

function normalizeValue(value, type) {
  if (value === null || value === undefined) return "";
  if (type === "date") return formatDate(value);
  if (type === "quarter") return parseQuarter(value).join(", ");
  if (type === "number") {
    const number = Number(value);
    return Number.isFinite(number) ? number : String(value);
  }
  return String(value);
}

function buildRequestChanges(current, values) {
  return fields.reduce((changes, [label, currentKey, valueKey, type]) => {
    const oldValue = normalizeValue(current[currentKey], type);
    const newValue = normalizeValue(values[valueKey], type);

    if (!Object.is(oldValue, newValue)) {
      changes.push({ field: label, oldValue, newValue });
    }

    return changes;
  }, []);
}

module.exports = {
  buildRequestChanges,
  parseQuarter,
};
