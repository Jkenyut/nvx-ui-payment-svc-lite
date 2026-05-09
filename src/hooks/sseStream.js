// hooks/useTransactionStream.js
import { useEffect, useState } from "react";

export const useSSE = (url) => {
  const [data, setData] = useState([]);
  const [status, setStatus] = useState("connecting");

  useEffect(() => {
    if (!url) return;

    const eventSource = new EventSource(url);

    eventSource.onopen = () => {
      setStatus("open");
    };

    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);

        setData((prev) => [parsed, ...prev].slice(0, 20));
      } catch (err) {
        console.error("SSE parse error", err);
      }
    };

    eventSource.onerror = () => {
      setStatus("error");
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [url]);

  return { data, status };
};
