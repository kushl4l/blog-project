import apiClient from "./axios";
import { sanitizeBlog } from "../utils/sanitize";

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
 * Milestone 2 implements read endpoints:
 * - GET /blog     (paginated list with optional `search` and `author` filters)
 * - GET /blog/:id (single blog reader)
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
