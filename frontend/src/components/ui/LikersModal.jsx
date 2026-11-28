import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { getBlogLikersRequest } from "../../api/blog.api";
import { getCommentLikersRequest } from "../../api/comment.api";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/error";
import Avatar from "./Avatar";
import Button from "./Button";
import ErrorBanner from "./ErrorBanner";

/**
 * Reusable viewport-centered modal showing users who liked an essay or comment.
 *
 * Rendered via `createPortal` into `document.body` so ancestor animations or
 * transforms never misalign `position: fixed`, locks background scroll while open,
 * and loads safely for whichever `targetType` + `targetId` is currently inspected.
 */
export default function LikersModal({
  isOpen,
  targetType,
  targetId,
  title = "People who liked this",
  subtitle = "",
  onClose,
}) {
  const { user } = useAuth();
  const headingId = useId();

  const [likers, setLikers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retryTick, setRetryTick] = useState(0);

  // Lock background scrolling and support Escape dismissal while open.
  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose?.();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Fetch likers whenever target essay/comment changes or modal opens.
  useEffect(() => {
    if (!isOpen || !targetId || !targetType) return undefined;

    let isCancelled = false;

    async function fetchLikers() {
      setLoading(true);
      setError("");
      setLikers([]);

      try {
        const result =
          targetType === "blog"
            ? await getBlogLikersRequest(targetId)
            : await getCommentLikersRequest(targetId);

        if (isCancelled) return;
        setLikers(result.likes);
      } catch (err) {
        if (isCancelled) return;
        setError(getErrorMessage(err, "Could not load likes right now."));
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    fetchLikers();

    return () => {
      isCancelled = true;
    };
  }, [isOpen, targetType, targetId, retryTick]);

  if (!isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto p-4"
    >
      {/* Viewport Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => onClose?.()}
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px] transition-opacity"
      />

      {/* Centered Scrollable Modal Panel */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-elevated animate-editorial-in"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id={headingId}
              className="font-serif text-xl font-medium text-ink sm:text-2xl"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 truncate text-xs text-ink-faint">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close likes modal"
            className="shrink-0 rounded-lg p-1.5 text-ink-faint transition hover:bg-surface-subtle hover:text-ink cursor-pointer"
          >
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {/* Scrollable Likers Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {loading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading people">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3 py-1 animate-pulse">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-surface-subtle" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-32 rounded bg-surface-subtle" />
                    <div className="h-2.5 w-44 rounded bg-surface-subtle" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="space-y-3 py-2">
              <ErrorBanner message={error} />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setRetryTick((prev) => prev + 1)}
              >
                Try again
              </Button>
            </div>
          ) : likers.length === 0 ? (
            <div className="py-8 text-center">
              <p className="font-serif text-lg font-medium text-ink">
                No likes yet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {targetType === "blog"
                  ? "Be the first reader to appreciate this essay."
                  : "No one has liked this comment yet."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-hairline">
              {likers.map((liker) => {
                const isSelf = Boolean(user?._id && liker._id === user._id);

                return (
                  <li
                    key={liker._id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        name={liker.fullName}
                        imageUrl={liker.profileImageURL}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {liker.fullName}
                        </p>
                        {liker.email && (
                          <p className="truncate text-xs text-ink-faint">
                            {liker.email}
                          </p>
                        )}
                      </div>
                    </div>

                    {isSelf && (
                      <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent">
                        You
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-hairline bg-paper px-5 py-3 text-xs text-ink-faint sm:px-6">
          <span>
            {!loading && !error
              ? `${likers.length} ${likers.length === 1 ? "person" : "people"}`
              : ""}
          </span>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
