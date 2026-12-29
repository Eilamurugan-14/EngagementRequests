const {
  all,
  get,
  run,
  withTransaction,
} = require("../config/database");

const {
  validateRequest,
} = require("../utils/requestValidator");

const {
  isValidTransition,
} = require("../utils/statusValidator");

const {
  logAudit,
} = require("../utils/auditLogger");

const {
  buildRequestChanges,
  parseQuarter,
} = require("../utils/requestAuditChanges");

function mapRequest(row) {
  return {
    id: row.Id,
    employee: row.EmployeeName,
    department: row.Department || "Unassigned",
    category: row.Category,
    event: row.EventTitle,
    title: row.EventTitle,
    eventDate: row.EventDate,
    venue: row.Venue,
    headcount: row.Headcount,
    budget: row.Budget,
    description: row.Description || "",
    quarter: parseQuarter(row.Quarter),
    status: row.Status,
    managerComments: row.ManagerComments || "",
    gccLeaderComments: row.GCCLeaderComments || "",
    actionDate: row.ManagerActionDate || null,
    gccLeaderActionDate: row.GCCLeaderActionDate || null,
    createdDate: row.CreatedDate,
  };
}

function quarterValue(value) {
  return JSON.stringify(
    Array.isArray(value)
      ? value
      : value
      ? [value]
      : []
  );
}

async function getRequests(req, res) {
  try {
    const rows = await all(`
      SELECT *
      FROM Requests WHERE IsDeleted = 0
      ORDER BY CreatedDate DESC, Id DESC
    `);

    res.json(rows.map(mapRequest));
  } catch (error) {
    console.error(
      "Database error while fetching requests:",
      error
    );

    res.status(500).json({
      message: "Unable to fetch requests",
    });
  }
}

async function getRequestById(req, res) {
  try {
    const row = await get(
      `
      SELECT *
      FROM Requests
      WHERE Id = ? AND IsDeleted = 0
      `,
      [req.params.id]
    );

    if (!row) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    res.json(mapRequest(row));
  } catch (error) {
    console.error(
      "Database error while fetching request:",
      error
    );

    res.status(500).json({
      message: "Unable to fetch request",
    });
  }
}

async function createRequest(req, res) {
  try {
    const body = req.body;

    const validationErrors =
      validateRequest(body);

    if (validationErrors.length) {
      return res.status(400).json({
        success: false,
        errors: validationErrors,
      });
    }

    const sequenceResult = await get(`
  SELECT NEXT VALUE FOR RequestIdSequence AS NextId
`);

const id = `ENG-${String(
  sequenceResult.NextId
).padStart(3, "0")}`;

    await run(
      `
      INSERT INTO Requests
      (
        Id,
        EmployeeName,
        Department,
        Category,
        EventTitle,
        EventDate,
        Venue,
        Headcount,
        Budget,
        Description,
        Quarter,
        Status,
        CreatedDate
      )
      VALUES
      (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
      `,
      [
        id,
        body.employee?.trim(),
        body.department ||
          "Unassigned",
        body.category,
        body.event ||
          body.title ||
          "Untitled Request",
        body.eventDate,
        body.venue?.trim(),
        Number(body.headcount),
        Number(body.budget),
        body.description || "",
        quarterValue(body.quarter),
        "Pending Manager",
        new Date().toISOString(),
      ]
    );

    const created = await get(
      `
      SELECT *
      FROM Requests
      WHERE Id = ?
      `,
      [id]
    );

    res.status(201).json(
      mapRequest(created)
    );
  } catch (error) {
    console.error(
      "Database error while creating request:",
      error
    );

    res.status(500).json({
      message: "Unable to create request",
    });
  }
}

async function updateRequest(req, res) {
  try {
    const body = req.body;

    const requiresValidation =
      body.employee !== undefined ||
      body.department !== undefined ||
      body.category !== undefined ||
      body.event !== undefined ||
      body.eventDate !== undefined ||
      body.venue !== undefined ||
      body.headcount !== undefined ||
      body.budget !== undefined ||
      body.quarter !== undefined ||
      body.description !== undefined;

    const result = await withTransaction(async (transaction) => {
      const current = await transaction.get(
        `
        SELECT *
        FROM Requests WITH (UPDLOCK, HOLDLOCK)
        WHERE Id = ? AND IsDeleted = 0
        `,
        [req.params.id]
      );

      if (!current) {
        return {
          status: 404,
          body: { message: "Request not found" },
        };
      }

      if (requiresValidation) {
        const validationErrors = validateRequest({
          employee: body.employee ?? current.EmployeeName,
          department: body.department ?? current.Department,
          category: body.category ?? current.Category,
          event: body.event ?? current.EventTitle,
          eventDate: body.eventDate ?? current.EventDate,
          venue: body.venue ?? current.Venue,
          headcount: body.headcount ?? current.Headcount,
          budget: body.budget ?? current.Budget,
          description:
            body.description ?? current.Description ?? "",
          quarter: body.quarter ?? parseQuarter(current.Quarter),
        });

        if (validationErrors.length) {
          return {
            status: 400,
            body: {
              success: false,
              errors: validationErrors,
            },
          };
        }
      }

      if (body.status !== undefined) {
        if (
          typeof body.status !== "string" ||
          !body.status.trim()
        ) {
          return {
            status: 400,
            body: {
              success: false,
              message: "Status must be a non-empty string.",
            },
          };
        }

        if (!isValidTransition(current.Status, body.status)) {
          return {
            status: 400,
            body: {
              success: false,
              message: `Invalid status transition from '${current.Status}' to '${body.status}'.`,
            },
          };
        }
      }

      const values = {
        employee:
          body.employee ??
          current.EmployeeName,
        department:
          body.department ??
          current.Department,
        category:
          body.category ??
          current.Category,
        event:
          body.event ??
          current.EventTitle,
        eventDate:
          body.eventDate ??
          current.EventDate,
        venue:
          body.venue ??
          current.Venue,
        headcount:
          body.headcount !== undefined
            ? Number(body.headcount)
            : current.Headcount,
        budget:
          body.budget !== undefined
            ? Number(body.budget)
            : current.Budget,
        description:
          body.description ??
          current.Description,
        quarter:
          body.quarter !== undefined
            ? quarterValue(body.quarter)
            : current.Quarter,
        status:
          body.status ??
          current.Status,
        managerComments:
          body.managerComments ??
          current.ManagerComments,
        gccLeaderComments:
          body.gccLeaderComments ??
          current.GCCLeaderComments,
        managerActionDate:
          body.managerComments !== undefined
            ? body.actionDate ||
              new Date().toISOString().slice(0, 10)
            : current.ManagerActionDate,
        gccLeaderActionDate:
          body.gccLeaderComments !== undefined
            ? body.gccLeaderActionDate ||
              new Date().toISOString().slice(0, 10)
            : current.GCCLeaderActionDate,
      };

      await transaction.run(
        `
        UPDATE Requests
        SET
          EmployeeName = ?,
          Department = ?,
          Category = ?,
          EventTitle = ?,
          EventDate = ?,
          Venue = ?,
          Headcount = ?,
          Budget = ?,
          Description = ?,
          Quarter = ?,
          Status = ?,
          ManagerComments = ?,
          GCCLeaderComments = ?,
          ManagerActionDate = ?,
          GCCLeaderActionDate = ?
        WHERE Id = ?
        `,
        [
          values.employee,
          values.department,
          values.category,
          values.event,
          values.eventDate,
          values.venue,
          values.headcount,
          values.budget,
          values.description,
          values.quarter,
          values.status,
          values.managerComments,
          values.gccLeaderComments,
          values.managerActionDate,
          values.gccLeaderActionDate,
          req.params.id,
        ]
      );

      const statusChanged = current.Status !== values.status;
      const changes = buildRequestChanges(current, values);

      if (statusChanged || changes.length > 0) {
        const actionBy =
          statusChanged
            ? current.Status === "Pending GCC Leader"
              ? "GCC Leader"
              : "Manager"
            : "User";

        await logAudit(
          {
            requestId: req.params.id,
            oldStatus: current.Status,
            newStatus: values.status,
            comments: statusChanged
              ? values.gccLeaderComments ||
                values.managerComments
              : "",
            actionBy,
            changeType: statusChanged ? "Status" : "Request Update",
            changes,
          },
          transaction.run
        );
      }

      const updated = await transaction.get(
        `
        SELECT *
        FROM Requests
        WHERE Id = ? AND IsDeleted = 0
        `,
        [req.params.id]
      );

      if (!updated) {
        throw new Error("Updated request could not be read.");
      }

      return { request: updated };
    });

    if (result.status) {
      return res.status(result.status).json(result.body);
    }

    res.json(mapRequest(result.request));
  } catch (error) {
    console.error("Database error while updating request:", error);

    res.status(500).json({
      message: "Unable to update request",
    });
  }
}

async function deleteRequest(req, res) {
  try {
    const result = await withTransaction(async (transaction) => {
      const current = await transaction.get(
        `
        SELECT *
        FROM Requests WITH (UPDLOCK, HOLDLOCK)
        WHERE Id = ? AND IsDeleted = 0
        `,
        [req.params.id]
      );

      if (!current) {
        return {
          status: 404,
          body: { message: "Request not found" },
        };
      }

      await transaction.run(
        `
        UPDATE Requests
        SET IsDeleted = 1
        WHERE Id = ? AND IsDeleted = 0
        `,
        [req.params.id]
      );

      await logAudit(
        {
          requestId: req.params.id,
          oldStatus: current.Status,
          newStatus: current.Status,
          actionBy: "User",
          changeType: "Deleted",
        },
        transaction.run
      );

      return {};
    });

    if (result.status) {
      return res.status(result.status).json(result.body);
    }

    res.json({
      message:
        "Request deleted successfully",
    });
  } catch (error) {
    console.error(
      "Database error while deleting request:",
      error
    );

    res.status(500).json({
      message: "Unable to delete request",
    });
  }
}


module.exports = {
  getRequests,
  getRequestById,
  createRequest,
  updateRequest,
  deleteRequest,
};