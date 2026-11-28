import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import ErrorBanner from "../ui/ErrorBanner";

/**
 * Compact editorial comment composer modal.
 *
 * Opens on demand from the "Add a comment" trigger instead of occupying
 * permanent vertical space below the essay. Preserves typed text if
 * submission fails, locks background scroll while open, and renders via
 * `createPortal` so `position: fixed` always centers in the viewport.
 */
export default function CommentForm({ isOpen, user, onSubmit, onClose }) {
  const inputId = useId();
  const textareaRef = useRef(null);

  const [content, setContent] = useState("");
  const [validationError, setValidationError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Lock background scroll, bind Escape key, and focus the textarea on open.
  useEffect(() => {
    if (!isOpen) return undefined;

    setValidationError("");
    setSubmitError("");

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 20);

    function handleKeyDown(event) {
      if (event.key === "Escape" && !submitting) {
        onClose?.();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, submitting, onClose]);

  function handleCancel() {
    if (submitting) return;
    setValidationError("");
    setSubmitError("");
    setContent("");
    onClose?.();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = content.trim();

    if (!trimmed) {
      setValidationError("Please write a comment before posting.");
      textareaRef.current?.focus();
      return;
    }

    setValidationError("");
    setSubmitError("");
    setSubmitting(true);

    try {
      await onSubmit(trimmed);
      setContent("");
      onClose?.();
    } catch (errMessage) {
      // Keep modal open and preserve typed `content` so user can edit and retry.
      setSubmitError(
        typeof errMessage === "string"
          ? errMessage
          : "Could not post your comment. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${inputId}-title`}
      className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto p-4 pt-12 sm:items-center sm:pt-4"
    >
      {/* Viewport Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => {
          if (!submitting) onClose?.();
        }}
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px] transition-opacity"
      />

      {/* Compact Editorial Composer Panel */}
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        noValidate
        className="relative z-10 w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-2xl border border-hairline bg-surface p-5 shadow-elevated animate-editorial-in sm:p-6"
      >
        <div className="flex items-center justify-between gap-3 border-b border-hairline pb-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar
              name={user?.fullName || "Reader"}
              imageUrl={user?.profileImageURL}
              size="sm"
            />
            <div className="min-w-0">
              <h3
                id={`${inputId}-title`}
                className="font-serif text-lg font-medium text-ink"
              >
                Add a comment
              </h3>
              <p className="truncate text-xs text-ink-faint">
                Commenting as <span className="font-medium text-ink-muted">{user?.fullName}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCancel}
            disabled={submitting}
            aria-label="Close comment composer"
            className="rounded-lg p-1.5 text-ink-faint transition hover:bg-surface-subtle hover:text-ink disabled:opacity-50"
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

        {submitError && (
          <div className="mt-4">
            <ErrorBanner message={submitError} onDismiss={() => setSubmitError("")} />
          </div>
        )}

        <div className="mt-4">
          <label htmlFor={inputId} className="sr-only">
            Comment
          </label>
          <textarea
            ref={textareaRef}
            id={inputId}
            rows={4}
            value={content}
            disabled={submitting}
            onChange={(e) => {
              setContent(e.target.value);
              if (validationError) setValidationError("");
              if (submitError) setSubmitError("");
            }}
            placeholder="Share a thoughtful note or perspective on this essay..."
            aria-invalid={Boolean(validationError)}
            className={`w-full resize-y rounded-xl border bg-paper px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-faint/80 transition focus:bg-surface focus:outline-none ${
              validationError
                ? "border-danger focus:border-danger focus:ring-2 focus:ring-danger/15"
                : "border-hairline-strong focus:border-ink focus:ring-2 focus:ring-ink/10"
            }`}
          />
          {validationError && (
            <p className="mt-1.5 text-xs text-danger">{validationError}</p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={submitting}
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={submitting}>
            {submitting ? "Posting..." : "Post Comment"}
          </Button>
        </div>
      </form>
    </div>,
    document.body
  );
}
