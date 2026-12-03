import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createBlogRequest } from "../api/blog.api";
import BlogForm from "../components/blog/BlogForm";
import PageContainer from "../components/layout/PageContainer";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../utils/error";

/**
 * Create Blog Page (`POST /blog/create`).
 * Sends multipart `FormData` with `title`, `body`, and optional `coverImage`.
 */
export default function CreateBlogPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  async function handlePublish({ title, body, coverImageFile }) {
    setSubmitting(true);
    setServerError("");

    try {
      const result = await createBlogRequest({
        title,
        body,
        coverImageFile,
      });

      showToast({
        type: "success",
        message: "Essay published successfully.",
      });

      if (result.blog?._id) {
        navigate(`/blogs/${result.blog._id}`, { replace: true });
      } else {
        navigate("/my-blogs", { replace: true });
      }
    } catch (error) {
      setServerError(
        getErrorMessage(error, "Could not publish your essay. Please try again.")
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageContainer narrow className="animate-editorial-in">
      <div className="border-b border-hairline pb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-ink-muted transition hover:text-ink"
        >
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z"
              clipRule="evenodd"
            />
          </svg>
          <span>Back to Editorial Feed</span>
        </Link>

        <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-accent uppercase">
          Folio Studio
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          Write a New Essay
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Compose your story, attach an optional cover image, and publish to the Folio
          journal.
        </p>
      </div>

      <div className="mt-8">
        <BlogForm
          mode="create"
          submitting={submitting}
          serverError={serverError}
          onDismissError={() => setServerError("")}
          onSubmit={handlePublish}
          cancelTo="/"
        />
      </div>
    </PageContainer>
  );
}
