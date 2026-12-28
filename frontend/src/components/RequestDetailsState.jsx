import "../styles/RequestDetailsState.css";

function RequestDetailsState({ isLoading, error, onRetry }) {
  if (isLoading) {
    return (
      <p className="request-details-loading" role="status">
        Loading request details...
      </p>
    );
  }

  if (error) {
    return (
      <div className="request-details-error" role="alert">
        <p>{error}</p>
        <button type="button" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  return null;
}

export default RequestDetailsState;
