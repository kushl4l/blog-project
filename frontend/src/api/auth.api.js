import apiClient from "./axios";
import { sanitizeUser } from "../utils/sanitize";

/**
 * Authentication API service matching `backend/routes/auth.routes.js`.
 *
 * All endpoints strictly preserve backend routes and payload shapes:
 * - POST /user/signup
 * - POST /user/login
 * - GET  /user/me
 * - POST /user/logout
 */

export async function signupRequest({ fullName, email, password }) {
  const { data } = await apiClient.post(
    "/user/signup",
    { fullName, email, password },
    { skipAuthExpiry: true }
  );
  return {
    ...data,
    user: sanitizeUser(data?.user),
  };
}

export async function loginRequest({ email, password }) {
  const { data } = await apiClient.post(
    "/user/login",
    { email, password },
    { skipAuthExpiry: true }
  );
  return {
    ...data,
    user: sanitizeUser(data?.user),
  };
}

export async function getMeRequest(options = {}) {
  const { data } = await apiClient.get("/user/me", {
    skipAuthExpiry: Boolean(options.silent),
  });
  return {
    ...data,
    user: sanitizeUser(data?.user),
  };
}

export async function logoutRequest() {
  const { data } = await apiClient.post("/user/logout", null, {
    skipAuthExpiry: true,
  });
  return data;
}
