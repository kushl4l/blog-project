import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  deleteBlogRequest,
  getBlogById,
  toggleBlogLikeRequest,
} from "../api/blog.api";
import CommentSection from "../components/comment/CommentSection";
import PageContainer from "../components/layout/PageContainer";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import ConfirmModal from "../components/ui/ConfirmModal";
import EmptyState from "../components/ui/EmptyState";
import ErrorBanner from "../components/ui/ErrorBanner";
import LikeButton from "../components/ui/LikeButton";
import LikersModal from "../components/ui/LikersModal";
import SignInPrompt from "../components/ui/SignInPrompt";
import { BlogDetailSkeleton } from "../components/ui/Skeletons";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../utils/error";
import { estimateReadingTime, formatEditorialDate } from "../utils/formatDate";

/**
 * Single Blog Reader Page (`GET /blog/:id`).
 *
 * Renders full essay typography, cover image, author attribution,
 * publication date, optimistic like toggle (`POST /blog/:id/like`),
 * owner-only Edit/Delete actions, and nested comments/replies (`CommentSection`).
 */
export default function BlogDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const [likePending, setLikePending] = useState(false);
  const [likePromptSlot, setLikePromptSlot] = useState(null);
  const [likersModalOpen, setLikersModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function fetchEssay() {
      setLoading(true);
      setErrorStatus(null);
      setErrorMessage("");
      setImageFailed(false);

      try {
        const result = await getBlogById(id);
        if (isCancelled) return;
        setBlog(result.blog);
      } catch (err) {
        if (isCancelled) return;
        setBlog(null);
        setErrorStatus(err?.response?.status || null);
        setErrorMessage(getErrorMessage(err, "Unable to load this essay."));
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    if (id) {
      fetchEssay();
    }

    return () => {
      isCancelled = true;
    };
  }, [id, retryTick]);

  async function handleToggleLike(slot = "header") {
    if (!user?._id) {
      setLikePromptSlot(slot);
      return;
    }

    if (likePending || !blog?._id) return;

    const previousLikes = Array.isArray(blog.likes) ? blog.likes : [];
    const alreadyLiked = previousLikes.includes(user._id);
    const optimisticLikes = alreadyLiked
      ? previousLikes.filter((uid) => uid !== user._id)
      : [...previousLikes, user._id];

    setLikePending(true);
    setBlog((prev) => (prev ? { ...prev, likes: optimisticLikes } : prev));

    try {
      const result = await toggleBlogLikeRequest(blog._id);
      const serverLikes = Array.isArray(result.blog?.likes)
        ? result.blog.likes
        : optimisticLikes;

      // Preserve populated `createdBy` while reconciling authoritative likes array
      setBlog((prev) => (prev ? { ...prev, likes: serverLikes } : prev));
    } catch (err) {
      setBlog((prev) => (prev ? { ...prev, likes: previousLikes } : prev));
      if (err?.response?.status !== 401) {
        showToast({
          type: "error",
          message: getErrorMessage(err, "Could not update like."),
        });
      }
    } finally {
      setLikePending(false);
    }
  }

  async function handleConfirmDelete() {
    if (!blog?._id) return;

    setDeleting(true);
    try {
      await deleteBlogRequest(blog._id);
      setDeleteModalOpen(false);
      showToast({
        type: "success",
        message: "Essay deleted successfully.",
      });
      navigate("/my-blogs", { replace: true });
    } catch (err) {
      showToast({
        type: "error",
        message: getErrorMessage(err, "Could not delete this essay."),
      });
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <PageContainer className="py-2">
        <BlogDetailSkeleton />
      </PageContainer>
    );
  }

  if (errorStatus === 400 || errorStatus === 404 || (!blog && !errorMessage)) {
    return (
      <PageContainer narrow className="animate-editorial-in">
        <EmptyState
          title={errorStatus === 400 ? "Invalid essay link" : "Essay not found"}
          description={
            errorMessage ||
            "This essay may have been removed by its author or the URL is incorrect."
          }
          action={
            <Link to="/">
              <Button variant="secondary">Back to Editorial Feed</Button>
            </Link>
          }
        />
      </PageContainer>
    );
  }

  if (errorMessage) {
    return (
      <PageContainer narrow className="space-y-4 animate-editorial-in">
        <ErrorBanner message={errorMessage} />
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setRetryTick((prev) => prev + 1)}>
            Try again
          </Button>
          <Link to="/">
            <Button variant="ghost">Back to Editorial Feed</Button>
          </Link>
        </div>
      </PageContainer>
    );
  }

  const author = blog?.createdBy;
  const authorId = author?._id || "";
  const authorName = author?.fullName || "Anonymous Writer";
  const authorEmail = author?.email || "";
  const isOwner = Boolean(user?._id && authorId && user._id === authorId);
  const publishedDate = formatEditorialDate(blog?.createdAt);
  const readingTime = estimateReadingTime(blog?.body);
  const hasCoverImage = Boolean(blog?.coverImageURL) && !imageFailed;

  const likes = Array.isArray(blog?.likes) ? blog.likes : [];
  const likedByMe = Boolean(user?._id && likes.includes(user._id));

  // Split multi-paragraph plain text safely on blank lines for editorial rhythm.
  const paragraphs = (blog?.body || "")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <PageContainer className="animate-editorial-in">
      <article className="mx-auto max-w-3xl">
        {/* Back Link & Author Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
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

          {isOwner && (
            <div className="flex items-center gap-2">
              <Link to={`/edit/${blog._id}`}>
                <Button variant="secondary" size="sm">
                  Edit Essay
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeleteModalOpen(true)}
                className="text-danger hover:bg-danger-soft hover:text-danger"
              >
                Delete
              </Button>
            </div>
          )}
        </div>

        {/* Article Header */}
        <header className="mt-6">
          <h1 className="font-serif text-3xl leading-[1.15] font-medium tracking-tight text-ink sm:text-5xl">
            {blog.title}
          </h1>

          {/* Author, Publication & Like Metadata */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-hairline py-4">
            <div className="flex items-center gap-3">
              <Avatar
                name={authorName}
                imageUrl={author?.profileImageURL}
                size="md"
              />
              <div>
                {authorId ? (
                  <Link
                    to={`/?author=${authorId}`}
                    state={{ authorName }}
                    className="text-sm font-semibold text-ink transition hover:text-accent hover:underline"
                  >
                    {authorName}
                  </Link>
                ) : (
                  <p className="text-sm font-semibold text-ink">{authorName}</p>
                )}
                <p className="text-xs text-ink-faint">
                  {publishedDate && <span>Published {publishedDate}</span>}
                  {publishedDate && readingTime && <span> · </span>}
                  <span>{readingTime}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <LikeButton
                liked={likedByMe}
                count={likes.length}
                pending={likePending}
                onToggle={() => handleToggleLike("header")}
                onCountClick={() => setLikersModalOpen(true)}
                countAriaLabel={`View ${likes.length} ${likes.length === 1 ? "person" : "people"} who appreciated this essay`}
              />

              {authorId && (
                <Link
                  to={`/?author=${authorId}`}
                  state={{ authorName }}
                  className="rounded-lg border border-hairline-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-surface-subtle"
                >
                  More from this author
                </Link>
              )}
            </div>
          </div>

          {!user?._id && likePromptSlot === "header" && (
            <SignInPrompt
              className="mt-4"
              message="Sign in to appreciate this essay and save your likes."
              notice="Sign in to like essays and join the conversation."
              onDismiss={() => setLikePromptSlot(null)}
            />
          )}
        </header>

        {/* Cover Image Showcase */}
        {hasCoverImage && (
          <figure className="mt-8 overflow-hidden rounded-2xl border border-hairline bg-surface-subtle shadow-card">
            <img
              src={blog.coverImageURL}
              alt={blog.title}
              onError={() => setImageFailed(true)}
              className="max-h-[540px] w-full object-cover"
            />
          </figure>
        )}

        {/* Long-Form Essay Body */}
        <div className="mx-auto mt-10 max-w-[68ch] space-y-6">
          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className="whitespace-pre-line font-serif text-lg leading-[1.82] text-ink sm:text-[19px]"
              >
                {paragraph}
              </p>
            ))
          ) : (
            <p className="whitespace-pre-line font-serif text-lg leading-[1.82] text-ink">
              {blog.body}
            </p>
          )}
        </div>

        {/* End-of-Essay Appreciation Bar */}
        <div className="mx-auto mt-12 max-w-[68ch] border-t border-hairline pt-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-ink-muted">
              {likedByMe
                ? "You appreciated this essay."
                : "Enjoyed reading this piece?"}
            </p>
            <LikeButton
              liked={likedByMe}
              count={likes.length}
              pending={likePending}
              onToggle={() => handleToggleLike("footer")}
              onCountClick={() => setLikersModalOpen(true)}
              countAriaLabel={`View ${likes.length} ${likes.length === 1 ? "person" : "people"} who appreciated this essay`}
            />
          </div>

          {!user?._id && likePromptSlot === "footer" && (
            <SignInPrompt
              className="mt-4"
              message="Sign in to appreciate this essay and save your likes."
              notice="Sign in to like essays and join the conversation."
              onDismiss={() => setLikePromptSlot(null)}
            />
          )}
        </div>

        {/* Author End-Note */}
        <footer className="mt-10 rounded-2xl border border-hairline bg-surface p-6 shadow-card">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <Avatar
                name={authorName}
                imageUrl={author?.profileImageURL}
                size="lg"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wider text-accent uppercase">
                  Written by
                </p>
                <p className="truncate font-serif text-xl font-medium text-ink">
                  {authorName}
                </p>
                {authorEmail && (
                  <p className="truncate text-xs text-ink-faint">{authorEmail}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {authorId && (
                <Link to={`/?author=${authorId}`} state={{ authorName }}>
                  <Button variant="secondary" size="sm">
                    Filter by author
                  </Button>
                </Link>
              )}
              <Link to="/">
                <Button variant="ghost" size="sm">
                  All essays
                </Button>
              </Link>
            </div>
          </div>
        </footer>

        {/* Comments & Nested Replies */}
        <CommentSection blogId={blog._id} blogAuthorId={authorId} />
      </article>

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Delete this essay?"
        description={`"${blog.title}" and its cover image will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete essay"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setDeleteModalOpen(false);
        }}
      />

      <LikersModal
        isOpen={likersModalOpen}
        targetType="blog"
        targetId={blog._id}
        title="People who appreciated this essay"
        subtitle={blog.title}
        onClose={() => setLikersModalOpen(false)}
      />
    </PageContainer>
  );
}
