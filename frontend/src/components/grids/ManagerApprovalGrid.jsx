import { AgGridReact } from "ag-grid-react";
import { themeQuartz } from "ag-grid-community";
import VisibilityIcon from "@mui/icons-material/Visibility";
import "../../styles/RequestTable.css";
import "../../styles/ManagerApprovalGrid.css";
import "./registerGridModules";

const managerActionColumn = {
  headerName: "Action",
  field: "action",
  sortable: false,
  filter: false,
  width: 80,
  
  cellRenderer: ManagerActionRenderer,
};

const managerDataColumns = [
  { headerName: "Request ID", field: "id", minWidth: 125,width:140},
  { headerName: "Employee Name", field: "employee", minWidth: 165,width:220 },
  { headerName: "Department", field: "department", minWidth: 150,width:200, valueFormatter: ({ value }) => value || "-" },
  { headerName: "Category", field: "category", minWidth: 145,width:200 },
  { headerName: "Event", field: "event", minWidth: 150,width:200 },
  { headerName: "Event Date", field: "eventDate", minWidth: 135,width:180 },
  {
    headerName: "Budget",
    field: "budget",
    minWidth: 120,
    width: 150,
    valueFormatter: ({ value }) => `₹${value ?? ""}`,
  },
  {
    headerName: "Status",
    field: "status",
    minWidth: 160,
    width: 200,
    cellRenderer: ManagerStatusRenderer,
  },
  { headerName: "Manager Comments", field: "managerComments", hide: true },
];

const managerColumnDefs = [managerActionColumn, ...managerDataColumns];
const managerHistoryColumnDefs = [
  {
    headerName: "Action",
    field: "action",
    sortable: false,
    filter: false,
    width: 80,
    cellRenderer: ManagerActionRenderer,
  },
  {
    headerName: "Request ID",
    field: "id",
    minWidth: 140,
    width: 160,
  },
  {
    headerName: "Employee Name",
    field: "employee",
    minWidth: 200,
    width: 220,
  },
  {
    headerName: "Department",
    field: "department",
    minWidth: 200,
    width: 220,
  },
  {
    headerName: "Category",
    field: "category",
    minWidth: 180,
    width: 200,
  },
  {
    headerName: "Event",
    field: "event",
    minWidth: 200,
    flex: 1,   // absorbs the missing Action-column space
  },
  {
    headerName: "Event Date",
    field: "eventDate",
    minWidth: 140,
    width: 180,
  },
  {
    headerName: "Budget",
    field: "budget",
    minWidth: 140,
    width: 140,
    valueFormatter: ({ value }) => `₹${value ?? ""}`,
  },
  {
    headerName: "Status",
    field: "status",
    minWidth: 160,
    width: 180,
    cellRenderer: ManagerStatusRenderer,
  },
];


function ManagerActionRenderer({ data, context }) {
  if (!data) return null;

  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={`View ${data.id}`}
      onClick={() => context.onView(data)}
    >
      <VisibilityIcon className="view-icon" />
    </button>
  );
}

function ManagerStatusRenderer({ value }) {
  const statusClass = `status-${value?.toLowerCase().replaceAll(" ", "-")}`;
  return <span className={`status-badge ${statusClass}`}>{value}</span>;
}

function ManagerApprovalGrid({ requests, showActions, onView, onGridReady }) {
  return (
    <div className="manager-grid-shell">
      <div
        className="ag-theme-quartz manager-grid"
        role="region"
        aria-label="Manager approval requests table"
      >
        <AgGridReact
          rowData={requests}
          columnDefs={showActions ? managerColumnDefs : managerHistoryColumnDefs}
          onGridReady={onGridReady}
          theme={themeQuartz}
          defaultColDef={{
            sortable: true,
            filter: true,
            resizable: true,
          }}
          context={{ onView }}
          pagination
          paginationPageSize={10}
          paginationPageSizeSelector={[10, 25, 50]}
          domLayout="autoHeight"
          animateRows
          rowClass="manager-grid-row"
          overlayNoRowsTemplate="<span>No requests found</span>"
        />
      </div>
    </div>
  );
}

export default ManagerApprovalGrid;
