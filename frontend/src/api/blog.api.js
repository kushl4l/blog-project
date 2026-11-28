import apiClient from "./axios";
import { sanitizeBlog, sanitizeUser } from "../utils/sanitize";

/**
 * Escapes RegExp metacharacters so user search queries containing characters
 * like `+`, `(`, `[`, or `?` match literally in MongoDB `$regex` instead of
 * throwing a 500 invalid-regex error on the backend.
 */
export function escapeSearchRegex(input = "") {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Blog API service matching `backend/routes/blog.routes.js`.
 *
 * Integrated endpoints:
 * - GET    /blog          (paginated list with optional `search` and `author` filters)
 * - GET    /blog/my-blogs (current user's own blogs)
 * - GET    /blog/:id      (single blog reader)
 * - POST   /blog/create   (create blog via multipart/form-data with `coverImage`)
 * - PUT    /blog/:id      (update own blog via multipart/form-data)
 * - DELETE /blog/:id      (delete own blog and its Cloudinary image)
 *
 * Every blog returned is passed through `sanitizeBlog` so author password hashes
 * exposed by `GET /blog` are stripped immediately before entering React state.
 */

export async function getAllBlogs({
  page = 1,
  limit = 6,
  search = "",
  author = "",
} = {}) {
  const params = { page, limit };

  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    params.search = escapeSearchRegex(trimmedSearch);
  }

  const trimmedAuthor = author.trim();
  if (trimmedAuthor) {
    params.author = trimmedAuthor;
  }

  const { data } = await apiClient.get("/blog", { params });

  return {
    success: Boolean(data?.success),
    message: data?.message || "",
    currentPage: Number(data?.currentPage) || page,
    totalPages: Number(data?.totalPages) || 0,
    totalBlogs: Number(data?.totalBlogs) || 0,
    blogs: Array.isArray(data?.blogs) ? data.blogs.map(sanitizeBlog) : [],
  };
}

export async function getBlogById(id) {
  const { data } = await apiClient.get(`/blog/${id}`);

  return {
    success: Boolean(data?.success),
    message: data?.message || "",
    blog: sanitizeBlog(data?.blog),
  };
}

export async function getMyBlogsRequest() {
  const { data } = await apiClient.get("/blog/my-blogs");
  const blogs = Array.isArray(data?.blogs) ? data.blogs.map(sanitizeBlog) : [];

  // Backend `getMyBlogs` does not apply `.sort({ createdAt: -1 })`, so we sort newest-first here.
  blogs.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  return {
    success: Boolean(data?.success),
    message: data?.message || "",
    count: Number(data?.count ?? blogs.length),
    blogs,
  };
}

/**
 * Creates a new blog using `multipart/form-data`.
 * Note: Backend `createBlog` returns `{ message, newBlog }` (not `blog`).
 */
export async function createBlogRequest({ title, body, coverImageFile }) {
  const formData = new FormData();
  formData.append("title", title.trim());
  formData.append("body", body.trim());

  if (coverImageFile) {
    formData.append("coverImage", coverImageFile);
  }

  const { data } = await apiClient.post("/blog/create", formData);

  return {
    message: data?.message || "Blog created",
    blog: sanitizeBlog(data?.newBlog),
  };
}

/**
 * Updates an existing blog using `multipart/form-data`.
 * When `coverImageFile` is omitted, the backend preserves the existing cover image.
 */
export async function updateBlogRequest(id, { title, body, coverImageFile }) {
  const formData = new FormData();

  if (title !== undefined) {
    formData.append("title", title.trim());
  }
  if (body !== undefined) {
    formData.append("body", body.trim());
  }
  if (coverImageFile) {
    formData.append("coverImage", coverImageFile);
  }

  const { data } = await apiClient.put(`/blog/${id}`, formData);

  return {
    success: Boolean(data?.success),
    message: data?.message || "Blog updated successfully",
    blog: sanitizeBlog(data?.blog),
  };
}

export async function deleteBlogRequest(id) {
  const { data } = await apiClient.delete(`/blog/${id}`);

  return {
    success: Boolean(data?.success),
    message: data?.message || "Blog deleted successfully",
  };
}

/**
 * Toggles like/unlike for an essay (`POST /blog/:id/like`).
 * Note: The returned `blog.createdBy` is an unpopulated ObjectId string,
 * so callers should merge `likes` rather than overwriting populated author info.
 */
export async function toggleBlogLikeRequest(id) {
  const { data } = await apiClient.post(`/blog/${id}/like`);

  return {
    success: Boolean(data?.success),
    message: data?.message || "",
    totalLikes: Number(data?.totalLikes ?? data?.blog?.likes?.length ?? 0),
    blog: sanitizeBlog(data?.blog),
  };
}

/**
 * Fetches users who liked an essay (`GET /blog/:id/likes`).
 */
export async function getBlogLikersRequest(id) {
  const { data } = await apiClient.get(`/blog/${id}/likes`);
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
