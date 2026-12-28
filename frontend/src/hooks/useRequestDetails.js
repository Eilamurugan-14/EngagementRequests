import { useCallback, useEffect, useState } from "react";
import { getRequestById } from "../services/api";

function useRequestDetails(requestId) {
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadState, setLoadState] = useState(null);

  useEffect(() => {
    if (!requestId) {
      setLoadState(null);
      return undefined;
    }

    let active = true;
    setLoadState({
      requestId,
      request: null,
      isLoading: true,
      error: "",
    });

    getRequestById(requestId)
      .then((request) => {
        if (!request || request.id !== requestId) {
          throw new Error("The server returned a different request.");
        }

        if (active) {
          setLoadState({
            requestId,
            request,
            isLoading: false,
            error: "",
          });
        }
      })
      .catch((error) => {
        console.error("Unable to load request details:", error);

        if (active) {
          setLoadState({
            requestId,
            request: null,
            isLoading: false,
            error:
              error.response?.data?.message ||
              "Unable to load the latest request details. Retry the request.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [requestId, loadAttempt]);

  const retry = useCallback(() => {
    setLoadAttempt((attempt) => attempt + 1);
  }, []);

  const hasCurrentRequest =
    Boolean(requestId) && loadState?.requestId === requestId;

  return {
    request: hasCurrentRequest ? loadState?.request ?? null : null,
    isLoading:
      Boolean(requestId) &&
      (!hasCurrentRequest || loadState.isLoading),
    error: hasCurrentRequest ? loadState.error : "",
    retry,
  };
}

export default useRequestDetails;
