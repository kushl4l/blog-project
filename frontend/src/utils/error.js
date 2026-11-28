/**
 * Normalizes Axios and Express error responses into a single readable message.
 *
 * Handles all formats returned by our backend:
 * 1. Plain string 400 errors from `/user/signup` and `/user/login` (e.g. "Email is already used")
 * 2. JSON objects with `{ message }` or `{ success: false, message }`
 * 3. HTML error responses (e.g. if Multer rejects an invalid file format)
 * 4. Network or timeout errors when `error.response` is missing
 */
export function getErrorMessage(error, fallbackMessage = "Something went wrong. Please try again.") {
  if (!error) return fallbackMessage;

  // Network failure (server offline, DNS failure, etc.)
  if (!error.response) {
    if (error.message === "Network Error") {
      return "Unable to reach the server. Please check that the backend is running.";
    }
    return error.message || fallbackMessage;
  }

  const { data, status } = error.response;

  // Plain text / string JSON errors returned by auth.controller.js
  if (typeof data === "string") {
    const trimmed = data.trim();
    // Avoid showing raw Express HTML stack traces in the UI
    if (trimmed.startsWith("<") || trimmed.toLowerCase().includes("<!doctype")) {
      if (status === 413) return "Uploaded file is too large.";
      if (status >= 500) return "Server error while processing your request.";
      return fallbackMessage;
    }
    return trimmed || fallbackMessage;
  }

  // Standard `{ message }` or `{ success: false, message }` JSON payloads
  if (data && typeof data === "object" && typeof data.message === "string") {
    return data.message;
  }

  if (status === 401) return "Please sign in to continue.";
  if (status === 403) return "You are not authorized to perform this action.";
  if (status === 404) return "The requested resource was not found.";

  return fallbackMessage;
}
