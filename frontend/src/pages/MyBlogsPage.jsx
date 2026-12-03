import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteBlogRequest, getMyBlogsRequest } from "../api/blog.api";
import PageContainer from "../components/layout/PageContainer";
import Button from "../components/ui/Button";
import ConfirmModal from "../components/ui/ConfirmModal";
import EmptyState from "../components/ui/EmptyState";
import ErrorBanner from "../components/ui/ErrorBanner";
import { BlogCardSkeleton } from "../components/ui/Skeletons";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../utils/error";
import {
  createExcerpt,
  estimateReadingTime,
  formatEditorialDate,
} from "../utils/formatDate";

/**
 * My Essays Page (`GET /blog/my-blogs`).
 * Displays all essays authored by the current user with Read, Edit, and Delete controls.
 */
export default function MyBlogsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryTick, setRetryTick] = useState(0);

  const [blogToDelete, setBlogToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function fetchMyBlogs() {
      setLoading(true);
      setError("");

      try {
        const result = await getMyBlogsRequest();
        if (isCancelled) return;
        setBlogs(result.blogs);
      } catch (err) {
        if (isCancelled) return;
        setError(getErrorMessage(err, "Could not load your essays right now."));
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    fetchMyBlogs();

    return () => {
      isCancelled = true;
    };
  }, [retryTick]);

  async function handleConfirmDelete() {
    if (!blogToDelete) return;

    setDeleting(true);
    try {
      await deleteBlogRequest(blogToDelete._id);
      setBlogs((prev) => prev.filter((item) => item._id !== blogToDelete._id));
      showToast({
        type: "success",
        message: "Essay deleted successfully.",
      });
      setBlogToDelete(null);
    } catch (err) {
      showToast({
        type: "error",
        message: getErrorMessage(err, "Could not delete this essay."),
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <PageContainer className="animate-editorial-in">
      {/* Header */}
      <section className="flex flex-col justify-between gap-5 border-b border-hairline pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
            Author Archive · {user?.fullName}
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-tight font-medium tracking-tight text-ink sm:text-5xl">
            My Essays
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            Review, update, or remove your published essays on Folio.
          </p>
        </div>

        <div className="flex items-center gap-4">
          {!loading && !error && (
            <span className="text-xs font-medium text-ink-faint">
              {blogs.length} {blogs.length === 1 ? "essay" : "essays"}
            </span>
          )}
          <Link to="/create">
            <Button size="md">Write New Essay</Button>
          </Link>
        </div>
      </section>

      {/* Main Content */}
      <section className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <BlogCardSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <div className="space-y-4">
            <ErrorBanner message={error} />
            <Button
              variant="secondary"
              onClick={() => setRetryTick((prev) => prev + 1)}
            >
              Try again
            </Button>
          </div>
        ) : blogs.length === 0 ? (
          <EmptyState
            title="You haven't published any essays yet"
            description="When you publish an essay, it will appear here so you can read, refine, or manage it anytime."
            icon={
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
                />
              </svg>
            }
            action={
              <Link to="/create">
                <Button>Write Your First Essay</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {blogs.map((blog) => {
              const publishedDate = formatEditorialDate(blog.createdAt);
              const updatedDate = formatEditorialDate(blog.updatedAt);
              const wasUpdated =
                blog.updatedAt &&
                blog.createdAt &&
                Math.abs(
                  new Date(blog.updatedAt).getTime() -
                    new Date(blog.createdAt).getTime()
                ) > 60_000;
              const readingTime = estimateReadingTime(blog.body);
              const excerpt = createExcerpt(blog.body, 175);

              return (
                <article
                  key={blog._id}
                  className="flex flex-col gap-5 rounded-2xl border border-hairline bg-surface p-5 shadow-card transition hover:border-hairline-strong sm:flex-row sm:items-stretch sm:p-6"
                >
                  {blog.coverImageURL && (
                    <Link
                      to={`/blogs/${blog._id}`}
                      className="block aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-surface-subtle sm:aspect-[4/3] sm:w-52"
                    >
                      <img
                        src={blog.coverImageURL}
                        alt={blog.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                      />
                    </Link>
                  )}

                  <div className="flex flex-1 flex-col justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-faint">
                        {publishedDate && <span>Published {publishedDate}</span>}
                        {wasUpdated && updatedDate && (
                          <span>· Edited {updatedDate}</span>
                        )}
                        <span>· {readingTime}</span>
                      </div>

                      <Link to={`/blogs/${blog._id}`} className="mt-2 block">
                        <h2 className="font-serif text-2xl leading-snug font-medium text-ink transition hover:text-accent">
                          {blog.title}
                        </h2>
                      </Link>

                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        {excerpt}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
                      <Link
                        to={`/blogs/${blog._id}`}
                        className="text-xs font-semibold text-accent transition hover:text-accent-hover hover:underline"
                      >
                        Read full essay →
                      </Link>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/edit/${blog._id}`}>
                          <Button variant="secondary" size="sm">
                            Edit
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setBlogToDelete(blog)}
                          className="text-danger hover:bg-danger-soft hover:text-danger"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmModal
        isOpen={Boolean(blogToDelete)}
        title="Delete this essay?"
        description={
          blogToDelete
            ? `"${blogToDelete.title}" and its cover image will be permanently removed. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete essay"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setBlogToDelete(null);
        }}
      />
    </PageContainer>
  );
}
