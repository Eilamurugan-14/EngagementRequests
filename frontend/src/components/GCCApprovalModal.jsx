import { useEffect, useState } from "react";
import Dialog from "@mui/material/Dialog";
import {
  updateRequest,
  getAuditHistory,
} from "../services/api";
import RequestAuditHistory from "./RequestAuditHistory";
import RequestDetailsState from "./RequestDetailsState";
import useRequestDetails from "../hooks/useRequestDetails";
import "../styles/GCCApprovalRequests.css";

function GCCApprovalModal({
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
    setComments(requestDetails?.gccLeaderComments || "");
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

  const isReadOnly = requestDetails?.status === "Pending Manager";

  const handleAction = async (status) => {
    setActionError("");
    setIsSaving(true);
    try {
      await updateRequest(requestDetails.id, {
        status,
        gccLeaderComments: comments,
        gccLeaderActionDate: new Date().toISOString().split("T")[0],
      });
      await refreshRequests({ afterAction: true });
      onClose();
    } catch (error) {
      console.error("Error updating GCC approval:", error);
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
      aria-labelledby="gcc-modal-title"
      fullWidth
      maxWidth="md"
      slotProps={{
        paper: { className: "modal-content gcc-modal-content" },
      }}
    >
        <div className="modal-header">
          <h2 id="gcc-modal-title">Request Details</h2>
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
            <div className="gcc-details-grid">
              <Detail label="Request ID" value={requestDetails.id} />
              <Detail label="Employee Name" value={requestDetails.employee} />
              <Detail label="Department" value={requestDetails.department || "-"} />
              <Detail label="Category" value={requestDetails.category} />
              <Detail label="Event" value={requestDetails.event} />
              <Detail label="Event Date" value={requestDetails.eventDate} />
              <Detail
                label="Budget"
                value={`₹${Number(requestDetails.budget || 0).toLocaleString("en-IN")}`}
              />
              <Detail
                label="Title"
                value={requestDetails.title || requestDetails.event}
              />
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

            {!isReadOnly && !isHistoryView && (
              <>
                <label
                  className="gcc-comments-label"
                  htmlFor="gcc-comments"
                >
                  Comments (optional)
                </label>

                <textarea
                  id="gcc-comments"
                  className="gcc-comments"
                  placeholder="Comments (optional)"
                  value={comments}
                  onChange={(event) => setComments(event.target.value)}
                  disabled={isSaving}
                />
              </>
            )}

            {actionError && (
              <p className="gcc-action-error" role="alert">
                {actionError}
              </p>
            )}

            <div className="gcc-button-group">
              <button
                type="button"
                className="cancel-btn"
                onClick={onClose}
                disabled={isSaving}
              >
                {isHistoryView || isReadOnly ? "Close" : "Cancel"}
              </button>

              {!isReadOnly && !isHistoryView && (
                <>
                  <button
                    type="button"
                    className="gcc-reject-btn"
                    onClick={() => handleAction("Rejected")}
                    disabled={isSaving}
                  >
                    Reject
                  </button>

                  <button
                    type="button"
                    className="gcc-approve-btn"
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
    <div className={`gcc-detail ${fullWidth ? "full-width" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default GCCApprovalModal;
