import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getBlogById, updateBlogRequest } from "../api/blog.api";
import BlogForm from "../components/blog/BlogForm";
import PageContainer from "../components/layout/PageContainer";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import ErrorBanner from "../components/ui/ErrorBanner";
import { BlogDetailSkeleton } from "../components/ui/Skeletons";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../utils/error";

/**
 * Edit Blog Page (`PUT /blog/:id`).
 *
 * Fetches the existing blog via `GET /blog/:id`, checks author ownership
 * against `user._id` before rendering the editor, preserves the existing cover
 * image if no replacement is chosen, and handles 400/403/404 backend errors.
 */
export default function EditBlogPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadStatus, setLoadStatus] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [retryTick, setRetryTick] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let isCancelled = false;

    async function loadBlog() {
      setLoading(true);
      setLoadStatus(null);
      setLoadError("");

      try {
        const result = await getBlogById(id);
        if (isCancelled) return;
        setBlog(result.blog);
      } catch (error) {
        if (isCancelled) return;
        setBlog(null);
        setLoadStatus(error?.response?.status || null);
        setLoadError(getErrorMessage(error, "Unable to load this essay for editing."));
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    if (id) {
      loadBlog();
    }

    return () => {
      isCancelled = true;
    };
  }, [id, retryTick]);

  async function handleUpdate({ title, body, coverImageFile }) {
    setSubmitting(true);
    setSubmitError("");

    try {
      await updateBlogRequest(id, {
        title,
        body,
        coverImageFile,
      });

      showToast({
        type: "success",
        message: "Essay updated successfully.",
      });

      navigate(`/blogs/${id}`, { replace: true });
    } catch (error) {
      setSubmitError(
        getErrorMessage(error, "Could not update this essay. Please try again.")
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <PageContainer className="py-2">
        <BlogDetailSkeleton />
      </PageContainer>
    );
  }

  if (loadStatus === 400 || loadStatus === 404 || (!blog && !loadError)) {
    return (
      <PageContainer narrow className="animate-editorial-in">
        <EmptyState
          title={loadStatus === 400 ? "Invalid essay link" : "Essay not found"}
          description={
            loadError ||
            "This essay could not be found. It may have been deleted."
          }
          action={
            <Link to="/my-blogs">
              <Button variant="secondary">Back to My Essays</Button>
            </Link>
          }
        />
      </PageContainer>
    );
  }

  if (loadError) {
    return (
      <PageContainer narrow className="space-y-4 animate-editorial-in">
        <ErrorBanner message={loadError} />
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setRetryTick((prev) => prev + 1)}>
            Try again
          </Button>
          <Link to="/my-blogs">
            <Button variant="ghost">Back to My Essays</Button>
          </Link>
        </div>
      </PageContainer>
    );
  }

  const isOwner = Boolean(
    user?._id && blog?.createdBy?._id && blog.createdBy._id === user._id
  );

  if (!isOwner) {
    return (
      <PageContainer narrow className="animate-editorial-in">
        <EmptyState
          title="Not authorized to edit"
          description="Only the original author of this essay can edit or replace its cover image."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to={`/blogs/${id}`}>
                <Button variant="secondary">Read essay</Button>
              </Link>
              <Link to="/my-blogs">
                <Button variant="ghost">My Essays</Button>
              </Link>
            </div>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer narrow className="animate-editorial-in">
      <div className="border-b border-hairline pb-6">
        <Link
          to={`/blogs/${id}`}
          className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-ink-muted transition hover:text-ink"
        >
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z"
              clipRule="evenodd"
            />
          </svg>
          <span>Back to Essay</span>
        </Link>

        <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-accent uppercase">
          Folio Studio · Editing
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          Edit Essay
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Refine your writing or upload a new cover image. Existing cover artwork stays
          intact unless replaced.
        </p>
      </div>

      <div className="mt-8">
        <BlogForm
          mode="edit"
          initialValues={{
            title: blog.title || "",
            body: blog.body || "",
            coverImageURL: blog.coverImageURL || "",
          }}
          submitting={submitting}
          serverError={submitError}
          onDismissError={() => setSubmitError("")}
          onSubmit={handleUpdate}
          cancelTo={`/blogs/${id}`}
        />
      </div>
    </PageContainer>
  );
}
