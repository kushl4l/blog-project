import apiClient from "./axios";
import { sanitizeComment, sanitizeUser } from "../utils/sanitize";

/**
 * Comment & Reply API service matching `backend/routes/comment.routes.js`.
 *
 * Integrated endpoints:
 * - GET    /comment/:blogId          (flat list of comments + replies for an essay)
 * - POST   /comment/:blogId          (create comment or nested reply via `parentComment`)
 * - PUT    /comment/:commentId       (update own comment)
 * - DELETE /comment/:commentId       (delete own comment & recursive replies)
 * - POST   /comment/:commentId/like  (toggle like/unlike on a comment)
 * - GET    /comment/my-comments      (current user's comments across essays)
 * - GET    /comment/:commentId/replies (direct replies for a single comment)
 */

export async function getCommentsByBlogRequest(blogId) {
  const { data } = await apiClient.get(`/comment/${blogId}`);

  return {
    success: Boolean(data?.success),
    message: data?.message || "",
    count: Number(data?.count ?? data?.comments?.length ?? 0),
    comments: Array.isArray(data?.comments)
      ? data.comments.map(sanitizeComment)
      : [],
  };
}

/**
 * Creates a top-level comment or nested reply.
 * Note: Backend returns `comment.createdBy` as an unpopulated ObjectId string.
 */
export async function createCommentRequest(
  blogId,
  { content, parentComment = null }
) {
  const payload = {
    content: content.trim(),
  };

  if (parentComment) {
    payload.parentComment = parentComment;
  }

  const { data } = await apiClient.post(`/comment/${blogId}`, payload);

  return {
    success: Boolean(data?.success),
    message: data?.message || "Comment created successfully",
    comment: sanitizeComment(data?.comment),
  };
}

/**
 * Updates an existing comment (`PUT /comment/:commentId`).
 * Note: Returned `comment.createdBy` is unpopulated; callers should merge `content`/`updatedAt`.
 */
export async function updateCommentRequest(commentId, { content }) {
  const { data } = await apiClient.put(`/comment/${commentId}`, {
    content: content.trim(),
  });

  return {
    success: Boolean(data?.success),
    message: data?.message || "Comment updated successfully",
    comment: sanitizeComment(data?.comment),
  };
}

export async function deleteCommentRequest(commentId) {
  const { data } = await apiClient.delete(`/comment/${commentId}`);

  return {
    success: Boolean(data?.success),
    message: data?.message || "Comment deleted successfully",
  };
}

/**
 * Toggles like/unlike for a comment (`POST /comment/:commentId/like`).
 * Note: Returned `comment.createdBy` is unpopulated; callers should merge `likes`.
 */
export async function toggleCommentLikeRequest(commentId) {
  const { data } = await apiClient.post(`/comment/${commentId}/like`);

  return {
    success: Boolean(data?.success),
    message: data?.message || "",
    liked: Boolean(data?.liked),
    totalLikes: Number(data?.totalLikes ?? data?.comment?.likes?.length ?? 0),
    comment: sanitizeComment(data?.comment),
  };
}

/**
 * Fetches users who liked a specific comment (`GET /comment/:commentId/likes`).
 */
export async function getCommentLikersRequest(commentId) {
  const { data } = await apiClient.get(`/comment/${commentId}/likes`);
  const likers = Array.isArray(data?.likes)
    ? data.likes.map(sanitizeUser).filter(Boolean)
    : [];

  return {
    success: Boolean(data?.success),
    message: data?.message || "",
    totalLikes: Number(data?.totalLikes ?? likers.length),
    likes: likers,
  };
}

export async function getRepliesRequest(commentId) {
  const { data } = await apiClient.get(`/comment/${commentId}/replies`);

  return {
    success: Boolean(data?.success),
    message: data?.message || "",
    count: Number(data?.count ?? data?.replies?.length ?? 0),
    replies: Array.isArray(data?.replies)
      ? data.replies.map(sanitizeComment)
      : [],
  };
}

export async function getMyCommentsRequest() {
  const { data } = await apiClient.get("/comment/my-comments");

  return {
    success: Boolean(data?.success),
    message: data?.message || "",
    count: Number(data?.count ?? data?.comments?.length ?? 0),
    comments: Array.isArray(data?.comments)
      ? data.comments.map((comment) => ({
          ...sanitizeComment(comment),
          blog: comment?.blog
            ? {
                _id: String(comment.blog._id),
                title: String(comment.blog.title || "Untitled Essay"),
              }
            : null,
        }))
      : [],
  };
}
