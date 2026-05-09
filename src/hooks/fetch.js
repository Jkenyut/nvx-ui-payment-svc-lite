import { v4 as uuidv4 } from "uuid";

export async function fetchWithRequestID(url, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    "Nvx-Request-Id": uuidv4(),
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));

    return data;
  } catch (err) {
    return {
      meta: {
        success: false,
        message: err.message || "Network error",
        status_code: 500,   
        request_id: uuidv4(),
      },
      data: null,
    };
  }
}
