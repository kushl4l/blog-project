/**
 * Data sanitization helpers.
 *
 * SECURITY NOTE:
 * `GET /blog` on the backend currently calls `.populate("createdBy")` without
 * `.select("-password")`, which causes the author's bcrypt password hash to be
 * included in the JSON payload.
 *
 * Until the backend adds `.select("-password")` before deployment, these helpers
 * strictly allowlist safe display fields so password hashes are immediately
 * discarded and never stored in React state, context, or UI components.
 */

export function sanitizeUser(rawUser) {
  if (!rawUser) return null;

  // Some endpoints return an unpopulated ObjectId string for `createdBy`.
  if (typeof rawUser === "string") {
    return { _id: rawUser };
  }

  const sanitized = {};

  if (rawUser._id !== undefined) sanitized._id = String(rawUser._id);
  if (rawUser.fullName !== undefined) sanitized.fullName = String(rawUser.fullName);
  if (rawUser.email !== undefined) sanitized.email = String(rawUser.email);
  if (rawUser.role !== undefined) sanitized.role = String(rawUser.role);
  if (rawUser.profileImageURL !== undefined) {
    sanitized.profileImageURL = String(rawUser.profileImageURL);
  }

  return sanitized;
}

export function sanitizeBlog(rawBlog) {
  if (!rawBlog) return null;

  return {
    ...rawBlog,
    createdBy: sanitizeUser(rawBlog.createdBy),
    likes: Array.isArray(rawBlog.likes) ? rawBlog.likes.map(String) : [],
  };
}

export function sanitizeComment(rawComment) {
  if (!rawComment) return null;

  return {
    ...rawComment,
    createdBy: sanitizeUser(rawComment.createdBy),
    likes: Array.isArray(rawComment.likes) ? rawComment.likes.map(String) : [],
  };
}
