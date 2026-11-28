import axios from "axios";

/**
 * Centralized Axios client for the Folio frontend.
 *
 * Key configuration:
 * - `baseURL`: Defaults to `/api`, which Vite proxies to the Express backend in dev
 *   so requests stay same-origin and cookies flow cleanly without backend CORS edits.
 * - `withCredentials: true`: Ensures the browser sends the HTTP-only `token` cookie
 *   on every request and stores `Set-Cookie` headers returned by `/user/login`.
 * - Note on Content-Type: We intentionally do NOT hardcode `Content-Type: application/json`
 *   on the client instance so Axios automatically uses `application/json` for plain objects
 *   and `multipart/form-data` (with boundary) when sending `FormData` for image uploads.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  withCredentials: true,
  headers: {
    "X-Requested-With": "XMLHttpRequest",
  },
});

let unauthorizedHandler = null;

/**
 * Allows AuthContext to register a callback that resets client auth state
 * whenever an authenticated API request returns 401 Unauthorized.
 */
export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const skipAuthExpiry = Boolean(error?.config?.skipAuthExpiry);

    // Trigger session-expiry cleanup only when an active protected call fails with 401,
    // skipping initial silent `/user/me` checks and login/signup attempts.
    if (status === 401 && !skipAuthExpiry && typeof unauthorizedHandler === "function") {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export default apiClient;
