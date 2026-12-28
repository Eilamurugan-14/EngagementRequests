import { useEffect, useState } from "react";
import Dialog from "@mui/material/Dialog";
import {
  updateRequest,
  getAuditHistory,
} from "../services/api";
import RequestAuditHistory from "./RequestAuditHistory";
import RequestDetailsState from "./RequestDetailsState";
import useRequestDetails from "../hooks/useRequestDetails";
import "../styles/ApprovalRequests.css";

function ApprovalModal({
  request,
  onClose,
  refreshRequests,
  isHistoryView = false,
})  {
  const [comments, setComments] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [auditHistory, setAuditHistory] = useState([]);
  const [isAuditLoading, setIsAuditLoading] = useState(false);
  const requestId = request?.id;
  const {
    request: requestDetails,
    isLoading,
    error: detailsError,
    retry,
  } = useRequestDetails(requestId);

  useEffect(() => {
    setComments(requestDetails?.managerComments || "");
  }, [requestDetails]);

  useEffect(() => {
    setActionError("");
  }, [requestId]);

  useEffect(() => {
    let active = true;

    if (!requestDetails?.id) {
      setAuditHistory([]);
      setIsAuditLoading(false);
      return () => {
        active = false;
      };
    }

    setAuditHistory([]);
    setIsAuditLoading(true);

    getAuditHistory(requestDetails.id)
      .then((history) => {
        if (active) setAuditHistory(history);
      })
      .catch((error) => {
        console.error("Error loading audit history:", error);
        if (active) setAuditHistory([]);
      })
      .finally(() => {
        if (active) setIsAuditLoading(false);
      });

    return () => {
      active = false;
    };
  }, [requestDetails?.id]);

  if (!request) return null;

  const handleAction = async (status) => {
    setActionError("");
    setIsSaving(true);
    try {
      await updateRequest(requestDetails.id, {
        status,
        managerComments: comments,
        actionDate: new Date().toISOString().split("T")[0],
      });
      await refreshRequests({ afterAction: true });
      onClose();
    } catch (error) {
      console.error("Error updating approval request:", error);
      setActionError("Unable to update the request. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={() => {
        if (!isSaving) onClose();
      }}
      aria-labelledby="approval-modal-title"
      fullWidth
      maxWidth="md"
      slotProps={{
        paper: { className: "modal-content approval-modal-content" },
      }}
    >
        <div className="modal-header">
          <h2 id="approval-modal-title">Request Details</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        {!requestDetails ? (
          <RequestDetailsState
            isLoading={isLoading}
            error={detailsError}
            onRetry={retry}
          />
        ) : (
          <>
            <div className="approval-details-grid">
              <Detail label="Request ID" value={requestDetails.id} />
              <Detail label="Employee Name" value={requestDetails.employee} />
              <Detail label="Category" value={requestDetails.category} />
              <Detail label="Event" value={requestDetails.event} />
              <Detail label="Event Date" value={requestDetails.eventDate} />
              <Detail label="Venue" value={requestDetails.venue} />
              <Detail label="Headcount" value={requestDetails.headcount} />
              <Detail label="Budget" value={`₹${requestDetails.budget}`} />
              <Detail label="Quarter" value={requestDetails.quarter} />
              <Detail label="Status" value={requestDetails.status} />
              <Detail
                label="Description"
                value={requestDetails.description || "-"}
                fullWidth
              />
            </div>

            <RequestAuditHistory
              items={auditHistory}
              isLoading={isAuditLoading}
            />

            {!isHistoryView && (
              <>
                <label
                  className="approval-comments-label"
                  htmlFor="manager-comments"
                >
                  Manager Comments
                </label>

                <textarea
                  id="manager-comments"
                  className="approval-comments"
                  placeholder="Add comments..."
                  value={comments}
                  onChange={(event) => setComments(event.target.value)}
                  disabled={isSaving}
                />
              </>
            )}

            {actionError && (
              <p className="approval-action-error" role="alert">
                {actionError}
              </p>
            )}

            <div className="approval-button-group">
              <button
                type="button"
                className="cancel-btn"
                onClick={onClose}
                disabled={isSaving}
              >
                {isHistoryView ? "Close" : "Cancel"}
              </button>

              {!isHistoryView && (
                <>
                  <button
                    type="button"
                    className="escalate-btn"
                    onClick={() => handleAction("Pending GCC Leader")}
                    disabled={isSaving}
                  >
                    Escalate to GCC Leader
                  </button>

                  <button
                    type="button"
                    className="reject-btn"
                    onClick={() => handleAction("Rejected")}
                    disabled={isSaving}
                  >
                    Reject
                  </button>

                  <button
                    type="button"
                    className="approve-btn"
                    onClick={() => handleAction("Approved")}
                    disabled={isSaving}
                  >
                    Approve
                  </button>
                </>
              )}
            </div>
          </>
        )}
    </Dialog>
  );
}

function Detail({ label, value, fullWidth = false }) {
  return (
    <div className={`approval-detail ${fullWidth ? "full-width" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default ApprovalModal;
