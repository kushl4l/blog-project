import { useState } from "react";
import { formatEditorialDateTime } from "../../utils/formatDate";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import LikeButton from "../ui/LikeButton";
import SignInPrompt from "../ui/SignInPrompt";
import ReplyForm from "./ReplyForm";

const MAX_INDENT_DEPTH = 2;

/**
 * Renders an individual comment or nested reply along with its child thread.
 *
 * Visual indentation caps cleanly at `MAX_INDENT_DEPTH` so multi-level threads
 * remain legible on mobile screens while still displaying who each reply addresses.
 */
export default function CommentItem({
  comment,
  depth = 0,
  currentUserId,
  blogAuthorId,
  pendingLikeIds,
  onToggleLike,
  onOpenLikes,
  onReplySubmit,
  onUpdateSubmit,
  onRequestDelete,
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [likePromptOpen, setLikePromptOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content || "");
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const authorName = comment.createdBy?.fullName || "Reader";
  const authorId = comment.createdBy?._id || "";
  const isOwner = Boolean(currentUserId && authorId && currentUserId === authorId);
  const isEssayAuthor = Boolean(blogAuthorId && authorId && blogAuthorId === authorId);

  const likes = Array.isArray(comment.likes) ? comment.likes : [];
  const likedByMe = Boolean(currentUserId && likes.includes(currentUserId));
  const isLikePending = Boolean(pendingLikeIds?.has(comment._id));

  const createdTimestamp = formatEditorialDateTime(comment.createdAt);
  const wasEdited =
    comment.updatedAt &&
    comment.createdAt &&
    Math.abs(
      new Date(comment.updatedAt).getTime() - new Date(comment.createdAt).getTime()
    ) > 60_000;

  async function handleSaveEdit(event) {
    event.preventDefault();
    const trimmed = editText.trim();

    if (!trimmed) {
      setEditError("Comment cannot be empty.");
      return;
    }

    setEditError("");
    setSavingEdit(true);

    try {
      await onUpdateSubmit(comment._id, trimmed);
      setEditing(false);
    } catch (errMessage) {
      setEditError(
        typeof errMessage === "string"
          ? errMessage
          : "Could not update this comment."
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handlePostReply(replyContent) {
    await onReplySubmit(replyContent, comment._id);
    setReplyOpen(false);
  }

  const hasReplies = Array.isArray(comment.replies) && comment.replies.length > 0;
  const shouldIndentChildren = depth < MAX_INDENT_DEPTH;

  return (
    <div
      className={
        depth === 0
          ? "rounded-2xl border border-hairline bg-surface p-5 shadow-card"
          : "pt-4"
      }
    >
      {/* Header: Author + Timestamps + Badges */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar
            name={authorName}
            imageUrl={comment.createdBy?.profileImageURL}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-sm font-semibold text-ink">
                {authorName}
              </span>

              {isEssayAuthor && (
                <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold tracking-wide text-accent uppercase">
                  Author
                </span>
              )}

              {comment.parentAuthorName && (
                <span className="text-xs text-ink-faint">
                  replied to{" "}
                  <span className="font-medium text-ink-muted">
                    {comment.parentAuthorName}
                  </span>
                </span>
              )}

              {comment.missingParent && (
                <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-faint">
                  Reply to unavailable comment
                </span>
              )}
            </div>

            <p className="text-xs text-ink-faint">
              {createdTimestamp}
              {wasEdited && <span className="ml-1.5 italic">(edited)</span>}
            </p>
          </div>
        </div>
      </div>

      {/* Body or Inline Edit Mode */}
      <div className="mt-3">
        {editing ? (
          <form onSubmit={handleSaveEdit} noValidate className="space-y-2.5">
            <textarea
              rows={3}
              autoFocus
              value={editText}
              disabled={savingEdit}
              onChange={(e) => {
                setEditText(e.target.value);
                if (editError) setEditError("");
              }}
              aria-label="Edit comment content"
              className={`w-full resize-y rounded-xl border bg-paper px-3 py-2 text-sm leading-relaxed text-ink focus:bg-surface focus:outline-none ${
                editError
                  ? "border-danger focus:border-danger focus:ring-2 focus:ring-danger/15"
                  : "border-hairline-strong focus:border-ink focus:ring-2 focus:ring-ink/10"
              }`}
            />
            {editError && <p className="text-xs text-danger">{editError}</p>}

            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={savingEdit}
                onClick={() => {
                  setEditing(false);
                  setEditText(comment.content || "");
                  setEditError("");
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={savingEdit}>
                {savingEdit ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        ) : (
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink sm:text-[15px]">
            {comment.content}
          </p>
        )}
      </div>

      {/* Action Bar */}
      {!editing && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <LikeButton
            size="sm"
            liked={likedByMe}
            count={likes.length}
            pending={isLikePending}
            onToggle={() => {
              if (!currentUserId) {
                setLikePromptOpen(true);
                return;
              }
              setLikePromptOpen(false);
              onToggleLike(comment._id);
            }}
            onCountClick={onOpenLikes ? () => onOpenLikes(comment) : undefined}
            countAriaLabel={`View ${likes.length} ${likes.length === 1 ? "person" : "people"} who liked comment by ${authorName}`}
          />

          <button
            type="button"
            onClick={() => setReplyOpen((prev) => !prev)}
            className="rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition hover:bg-surface-subtle hover:text-ink cursor-pointer"
          >
            {replyOpen ? "Close reply" : "Reply"}
          </button>

          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditText(comment.content || "");
                  setEditError("");
                  setEditing(true);
                  setReplyOpen(false);
                }}
                className="rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition hover:bg-surface-subtle hover:text-ink cursor-pointer"
              >
                Edit
              </button>

              <button
                type="button"
                onClick={() => onRequestDelete(comment)}
                className="rounded-md px-2 py-1 text-xs font-medium text-danger transition hover:bg-danger-soft cursor-pointer"
              >
                Delete
              </button>
            </>
          )}
        </div>
      )}

      {/* Inline Like Sign-In Prompt */}
      {!currentUserId && likePromptOpen && (
        <SignInPrompt
          compact
          className="mt-3"
          message="Sign in to like comments."
          notice="Sign in to like comments and participate in the discussion."
          onDismiss={() => setLikePromptOpen(false)}
        />
      )}

      {/* Inline Reply Composer or Sign-In Prompt */}
      {replyOpen &&
        (currentUserId ? (
          <ReplyForm
            parentAuthorName={authorName}
            onSubmit={handlePostReply}
            onCancel={() => setReplyOpen(false)}
          />
        ) : (
          <SignInPrompt
            compact
            className="mt-3"
            message={`Sign in to reply to ${authorName}.`}
            notice="Sign in to reply to comments on Folio."
            onDismiss={() => setReplyOpen(false)}
          />
        ))}

      {/* Recursive Child Replies */}
      {hasReplies && (
        <div
          className={`mt-4 space-y-2 border-l-2 border-hairline ${
            shouldIndentChildren ? "ml-3 pl-3.5 sm:ml-6 sm:pl-5" : "pl-3.5 sm:pl-4"
          }`}
        >
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply._id}
              comment={reply}
              depth={depth + 1}
              currentUserId={currentUserId}
              blogAuthorId={blogAuthorId}
              pendingLikeIds={pendingLikeIds}
              onToggleLike={onToggleLike}
              onOpenLikes={onOpenLikes}
              onReplySubmit={onReplySubmit}
              onUpdateSubmit={onUpdateSubmit}
              onRequestDelete={onRequestDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
