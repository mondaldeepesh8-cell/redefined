/**
 * ResQRoute — centralized API client.
 * All frontend ↔ backend communication flows through this module.
 * Errors are converted to friendly, human-readable messages.
 */
const BASE = (import.meta.env && import.meta.env.VITE_API_URL) || "/api";

export function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("rq_token") : null;
}

async function request(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  const t = token || getToken();
  if (t) headers.Authorization = `Bearer ${t}`;

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error("Network problem. Please check your internet connection and try again.");
  }

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    /* non-JSON response */
  }

  if (!res.ok) {
    const message =
      (data && data.message) ||
      (res.status === 401
        ? "Your session has expired. Please log in again."
        : "Something went wrong. Please try again.");
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return data ? data.data : data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body }),
  patch: (path, body) => request(path, { method: "PATCH", body }),
  del: (path) => request(path, { method: "DELETE" }),
};
