import { useState, useEffect } from "react";
import "../styles/EngagementRequests.css";
import EmployeeGrid from "../components/grids/EmployeeGrid";
import RequestModal from "../components/RequestModal";
import { getRequests } from "../services/api";

function EngagementRequests() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editingRequest, setEditingRequest] = useState(null);
  const [viewMode, setViewMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [userType, setUserType] = useState("Employee");

  const loadRequests = async () => {
    setIsLoading(true);
    setLoadError("");

    try {
      const data = await getRequests();
      setRequests(data);
    } catch (error) {
      console.error("Error fetching requests:", error);
      setLoadError(
        "Couldn't load engagement requests. Check your connection and try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const openNewRequest = () => {
    setEditingRequest(null);
    setViewMode(false);
    setIsModalOpen(true);
  };
  const normalizedSearchTerm = searchTerm.trim().toLowerCase();
  const filteredRequests = normalizedSearchTerm
    ? requests.filter((request) =>
        ["employee", "category", "event"].some((field) =>
          String(request[field] ?? "")
            .toLowerCase()
            .includes(normalizedSearchTerm)
        )
      )
    : requests;

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-content">
          <div>
            <h1 className="page-title">
              My Engagement Requests
            </h1>

            <p className="page-subtitle">
              View and manage your engagement requests
            </p>
          </div>

          <button
            className="new-btn"
            onClick={openNewRequest}
          >
            + New Request
          </button>
        </div>
      </div>

      <div
        className="grid-container"
        role="region"
        aria-label="Engagement requests"
        aria-busy={isLoading}
      >
        <div className="grid-toolbar">
          <label htmlFor="request-search">Search</label>
          <input
            id="request-search"
            type="text"
            placeholder="Search by Employee, Category or Event"
            className="search-box"
            value={searchTerm}
            onChange={(e) =>
              setSearchTerm(e.target.value)
            }
          />

          <label htmlFor="request-role">View as</label>
          <select
            id="request-role"
            value={userType}
            onChange={(e) =>
              setUserType(e.target.value)
            }
            className="role-dropdown"
          >
            <option value="Employee">
              Employee
            </option>
            <option value="Manager">
              Manager
            </option>
            <option value="GCC Leader">
              GCC Leader
            </option>
          </select>
        </div>

        {isLoading && (
          <div className="request-state" role="status">
            Loading requests...
          </div>
        )}

        {!isLoading && loadError && (
          <div className="request-state request-state-error" role="alert">
            <p>{loadError}</p>
            <button
              type="button"
              className="retry-btn"
              onClick={loadRequests}
            >
              Retry
            </button>
          </div>
        )}

        {!isLoading && !loadError && requests.length === 0 && (
          <div className="request-state" role="status">
            <h3>No requests yet</h3>
            <p>Create an engagement request to get started.</p>
            <button
              type="button"
              className="new-btn"
              onClick={openNewRequest}
            >
              Create request
            </button>
          </div>
        )}

        {!isLoading &&
          !loadError &&
          requests.length > 0 &&
          filteredRequests.length === 0 && (
            <div className="request-state" role="status">
              <p>No requests match “{searchTerm.trim()}”.</p>
              <button
                type="button"
                className="clear-search-btn"
                onClick={() => setSearchTerm("")}
              >
                Clear search
              </button>
            </div>
          )}

        {!isLoading &&
          requests.length > 0 &&
          filteredRequests.length > 0 && (
            <EmployeeGrid
              requests={filteredRequests}
              searchTerm=""
              onEdit={(request) => {
                setEditingRequest(request);
                setViewMode(false);
                setIsModalOpen(true);
              }}
              onView={(request) => {
                setEditingRequest(request);
                setViewMode(true);
                setIsModalOpen(true);
              }}
            />
          )}
      </div>

      <RequestModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingRequest(null);
          setViewMode(false);
        }}
        refreshRequests={loadRequests}
        editingRequest={editingRequest}
        viewMode={viewMode}
      />
    </div>
  );
}

export default EngagementRequests;