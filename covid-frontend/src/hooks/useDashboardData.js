import { useCallback, useEffect, useState } from "react";

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Unable to load dashboard data. Please try again.";

const useDashboardData = (loadData) => {
  const [result, setResult] = useState(null);
  const [requestKey, setRequestKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    loadData(controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) {
          setResult({ loadData, requestKey, data: response, error: "" });
        }
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setResult({ loadData, requestKey, data: null, error: getErrorMessage(requestError) });
        }
      });

    return () => controller.abort();
  }, [loadData, requestKey]);

  const retry = useCallback(() => {
    setRequestKey((current) => current + 1);
  }, []);

  const resultIsCurrent =
    result?.loadData === loadData && result?.requestKey === requestKey;

  return {
    data: resultIsCurrent ? result.data : null,
    loading: !resultIsCurrent,
    error: resultIsCurrent ? result.error : "",
    retry,
  };
};

export default useDashboardData;
