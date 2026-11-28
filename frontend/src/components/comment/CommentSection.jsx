import { useEffect, useMemo, useState } from "react";
import {
  createCommentRequest,
  deleteCommentRequest,
  getCommentsByBlogRequest,
  toggleCommentLikeRequest,
  updateCommentRequest,
} from "../../api/comment.api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  buildCommentTree,
  removeCommentSubtree,
} from "../../utils/commentTree";
import { getErrorMessage } from "../../utils/error";
import Button from "../ui/Button";
import ConfirmModal from "../ui/ConfirmModal";
import EmptyState from "../ui/EmptyState";
import ErrorBanner from "../ui/ErrorBanner";
import LikersModal from "../ui/LikersModal";
import SignInPrompt from "../ui/SignInPrompt";
import CommentForm from "./CommentForm";
import CommentItem from "./CommentItem";

/**
 * Complete discussion section for an essay (`GET/POST /comment/:blogId`,
 * `PUT/DELETE /comment/:commentId`, `POST /comment/:commentId/like`).
 */
export default function CommentSection({ blogId, blogAuthorId }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryTick, setRetryTick] = useState(0);

  const [composerOpen, setComposerOpen] = useState(false);
  const [composerAuthPrompt, setComposerAuthPrompt] = useState(false);
  const [commentForLikers, setCommentForLikers] = useState(null);
  const [pendingLikeIds, setPendingLikeIds] = useState(() => new Set());
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function fetchComments() {
      setLoading(true);
      setError("");

      try {
        const result = await getCommentsByBlogRequest(blogId);
        if (isCancelled) return;
        setComments(result.comments);
      } catch (err) {
        if (isCancelled) return;
        setError(getErrorMessage(err, "Unable to load comments right now."));
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    if (blogId) {
      fetchComments();
    }

    return () => {
      isCancelled = true;
    };
  }, [blogId, retryTick]);

  const commentTree = useMemo(() => buildCommentTree(comments), [comments]);

  function handleOpenComposer() {
    if (!user?._id) {
      setComposerAuthPrompt(true);
      return;
    }
    setComposerAuthPrompt(false);
    setComposerOpen(true);
  }

  async function handleCreateComment(content, parentComment = null) {
    if (!user?._id) {
      setComposerAuthPrompt(true);
      return;
    }

    try {
      const result = await createCommentRequest(blogId, {
        content,
        parentComment,
      });

      // Backend returns `createdBy` as an unpopulated ObjectId string,
      // so we hydrate display info immediately from the authenticated user.
      const hydratedComment = {
        ...result.comment,
        createdBy: {
          _id: user._id,
          fullName: user.fullName,
          profileImageURL: user.profileImageURL,
        },
      };

      setComments((prev) => [hydratedComment, ...prev]);

      showToast({
        type: "success",
        message: parentComment ? "Reply posted." : "Comment posted.",
      });
    } catch (err) {
      throw getErrorMessage(err, "Could not post your comment.");
    }
  }

  async function handleUpdateComment(commentId, content) {
    try {
      const result = await updateCommentRequest(commentId, { content });

      setComments((prev) =>
        prev.map((item) =>
          item._id === commentId
            ? {
                ...item,
                content: result.comment?.content ?? content,
                updatedAt: result.comment?.updatedAt ?? new Date().toISOString(),
              }
            : item
        )
      );

      showToast({
        type: "success",
        message: "Comment updated.",
      });
    } catch (err) {
      throw getErrorMessage(err, "Could not update comment.");
    }
  }

  async function handleConfirmDelete() {
    if (!commentToDelete?._id) return;

    setDeleting(true);
    try {
      await deleteCommentRequest(commentToDelete._id);
      setComments((prev) => removeCommentSubtree(prev, commentToDelete._id));
      setCommentToDelete(null);
      showToast({
        type: "success",
        message: "Comment deleted.",
      });
    } catch (err) {
      showToast({
        type: "error",
        message: getErrorMessage(err, "Could not delete comment."),
      });
    } finally {
      setDeleting(false);
    }
  }

  async function handleToggleCommentLike(commentId) {
    if (!user?._id) {
      return;
    }

    if (pendingLikeIds.has(commentId)) return;

    const target = comments.find((item) => item._id === commentId);
    if (!target) return;

    const previousLikes = Array.isArray(target.likes) ? target.likes : [];
    const alreadyLiked = previousLikes.includes(user._id);
    const optimisticLikes = alreadyLiked
      ? previousLikes.filter((id) => id !== user._id)
      : [...previousLikes, user._id];

    // Mark pending + apply optimistic update immediately
    setPendingLikeIds((prev) => new Set(prev).add(commentId));
    setComments((prev) =>
      prev.map((item) =>
        item._id === commentId ? { ...item, likes: optimisticLikes } : item
      )
    );

    try {
      const result = await toggleCommentLikeRequest(commentId);
      const serverLikes = Array.isArray(result.comment?.likes)
        ? result.comment.likes
        : optimisticLikes;

      // Reconcile server likes while preserving populated `createdBy`
      setComments((prev) =>
        prev.map((item) =>
          item._id === commentId ? { ...item, likes: serverLikes } : item
        )
      );
    } catch (err) {
      // Rollback optimistic change on failure
      setComments((prev) =>
        prev.map((item) =>
          item._id === commentId ? { ...item, likes: previousLikes } : item
        )
      );
      if (err?.response?.status !== 401) {
        showToast({
          type: "error",
          message: getErrorMessage(err, "Could not update comment like."),
        });
      }
    } finally {
      setPendingLikeIds((prev) => {
        const next = new Set(prev);
        next.delete(commentId);
        return next;
      });
    }
  }

  return (
    <section aria-labelledby="discussion-heading" className="mt-14 border-t border-hairline pt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
            Discussion
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-3">
            <h2
              id="discussion-heading"
              className="font-serif text-3xl font-medium text-ink"
            >
              Comments
            </h2>
            {!loading && !error && (
              <span className="text-xs font-medium text-ink-faint">
                {comments.length} {comments.length === 1 ? "comment" : "comments"}
              </span>
            )}
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleOpenComposer}
        >
          <span className="inline-flex items-center gap-1.5">
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5 text-ink-muted"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M10 2c-4.418 0-8 2.91-8 6.5 0 1.98 1.095 3.754 2.825 4.946l-.708 2.65a.75.75 0 001.033.868l3.01-1.368c.593.106 1.21.163 1.84.163 4.418 0 8-2.91 8-6.5S14.418 2 10 2z"
                clipRule="evenodd"
              />
            </svg>
            <span>Add a comment</span>
          </span>
        </Button>
      </div>

      {/* Inline Sign-In Prompt for Logged-Out Visitors */}
      {!user?._id && composerAuthPrompt && (
        <SignInPrompt
          className="mt-4"
          message="Sign in to share a comment on this essay."
          notice="Sign in to post comments and join the discussion."
          onDismiss={() => setComposerAuthPrompt(false)}
        />
      )}

      {/* Compact Modal Comment Composer */}
      <CommentForm
        isOpen={composerOpen}
        user={user}
        onSubmit={(text) => handleCreateComment(text, null)}
        onClose={() => setComposerOpen(false)}
      />

      {/* Comments Feed */}
      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading comments">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="rounded-2xl border border-hairline bg-surface p-5 shadow-card animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-surface-subtle" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-28 rounded bg-surface-subtle" />
                    <div className="h-2.5 w-36 rounded bg-surface-subtle" />
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="h-3.5 w-full rounded bg-surface-subtle" />
                  <div className="h-3.5 w-4/5 rounded bg-surface-subtle" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="space-y-3">
            <ErrorBanner message={error} />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRetryTick((prev) => prev + 1)}
            >
              Try again
            </Button>
          </div>
        ) : commentTree.length === 0 ? (
          <EmptyState
            title="No comments yet"
            description="Be the first to share a thoughtful perspective on this essay."
            action={
              <Button variant="secondary" size="sm" onClick={handleOpenComposer}>
                Add a comment
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {commentTree.map((rootComment) => (
              <CommentItem
                key={rootComment._id}
                comment={rootComment}
                depth={0}
                currentUserId={user?._id}
                blogAuthorId={blogAuthorId}
                pendingLikeIds={pendingLikeIds}
                onToggleLike={handleToggleCommentLike}
                onOpenLikes={setCommentForLikers}
                onReplySubmit={(replyText, parentId) =>
                  handleCreateComment(replyText, parentId)
                }
                onUpdateSubmit={handleUpdateComment}
                onRequestDelete={setCommentToDelete}
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(commentToDelete)}
        title="Delete this comment?"
        description={
          commentToDelete?.replies?.length > 0
            ? "This comment and all of its nested replies will be permanently removed. This cannot be undone."
            : "This comment will be permanently removed. This cannot be undone."
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) setCommentToDelete(null);
        }}
      />

      <LikersModal
        isOpen={Boolean(commentForLikers)}
        targetType="comment"
        targetId={commentForLikers?._id}
        title="People who liked this comment"
        subtitle={
          commentForLikers
            ? `Comment by ${commentForLikers.createdBy?.fullName || "Reader"}`
            : ""
        }
        onClose={() => setCommentForLikers(null)}
      />
    </section>
  );
}
